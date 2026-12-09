import mongoose from "mongoose";
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createTestReplicaSet } from "./helpers/mongoTestServer.js";
import User from "../src/models/User.js";
import BrainInteraction from "../src/models/BrainInteraction.js";

import {
    getBehaviorSignals,
    recordBrainInteraction,
} from "../src/brain/services/brainInteraction.service.js";

// -----------------------------------------------------------------------------
// Test setup
// -----------------------------------------------------------------------------

let replicaSet;
let user;
let otherUser;

const now = new Date("2026-11-02T12:00:00.000Z");

const recommendation = {
    type: "practice_company_question",
    problemNumber: 42,
    title: "Trapping Rain Water",
    topic: "Arrays",
    difficulty: "Hard",
    companies: ["Google"],
};

const TEST_DB_PATH = "D:\\MongoTemp\\brain-interactions";

before(async () => {
    replicaSet = await createTestReplicaSet("brain-interactions");

    await mongoose.connect(replicaSet.getUri(), {
        dbName: "laddr_brain_interactions_test",
    });

    await Promise.all([
        User.init(),
        BrainInteraction.init(),
    ]);
});

after(async () => {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
    }

    if (replicaSet) {
        await replicaSet.stop();
    }
});

beforeEach(async () => {
    await Promise.all([
        User.deleteMany({}),
        BrainInteraction.deleteMany({}),
    ]);

    [user, otherUser] = await Promise.all([
        User.create({
            googleId: "interaction-user",
            name: "Interaction",
            email: "interaction@example.com",
        }),

        User.create({
            googleId: "interaction-other",
            name: "Other",
            email: "other-interaction@example.com",
        }),
    ]);
});

// -----------------------------------------------------------------------------
// 1. Recommendation lifecycle
// -----------------------------------------------------------------------------

test("records an impression and explicit completion", async () => {
    await recordBrainInteraction({
        userId: user._id,
        payload: {
            event: "shown",
            recommendationId: "rec-1",
            recommendation,
        },
        now,
    });

    await recordBrainInteraction({
        userId: user._id,
        payload: {
            event: "completed",
            recommendationId: "rec-1",
            recommendation,
        },
        now: new Date(now.getTime() + 1000),
    });

    const signals = await getBehaviorSignals({
        userId: user._id,
        now: new Date(now.getTime() + 2000),
    });

    assert.equal(signals.evidenceCount, 1);

    assert.equal(signals.totals.shown, 1);
    assert.equal(signals.totals.completed, 1);

    assert.equal(signals.byTopic.Arrays.completed, 1);
    assert.equal(signals.byDifficulty.Hard.completed, 1);
    assert.equal(signals.byCompany.Google.completed, 1);

    assert.deepEqual(signals.dismissedProblemNumbers, []);
});

// -----------------------------------------------------------------------------
// 2. User isolation
// -----------------------------------------------------------------------------

test("does not expose one user's behavior to another user", async () => {
    await recordBrainInteraction({
        userId: user._id,
        payload: {
            event: "dismissed",
            recommendationId: "private-rec-1",
            recommendation,
        },
        now,
    });

    const signals = await getBehaviorSignals({
        userId: otherUser._id,
        now,
    });

    assert.equal(signals.evidenceCount, 0);

    assert.equal(signals.totals.shown, 0);
    assert.equal(signals.totals.dismissed, 0);

    assert.deepEqual(signals.dismissedProblemNumbers, []);
    assert.deepEqual(signals.repeatedDismissals, []);
});

// -----------------------------------------------------------------------------
// 3. Input validation
// -----------------------------------------------------------------------------

test("rejects invalid events", async () => {
    await assert.rejects(
        recordBrainInteraction({
            userId: user._id,
            payload: {
                event: "ignored",
                recommendationId: "invalid-event",
                recommendation,
            },
            now,
        }),
        /event must be/
    );
});

test("rejects missing recommendation IDs", async () => {
    await assert.rejects(
        recordBrainInteraction({
            userId: user._id,
            payload: {
                event: "shown",
                recommendationId: "",
                recommendation,
            },
            now,
        }),
        /recommendationId is required/
    );
});

// -----------------------------------------------------------------------------
// 4. Impression deduplication
// -----------------------------------------------------------------------------

test("deduplicates repeated impressions for the same recommendation", async () => {
    const payload = {
        event: "shown",
        recommendationId: "rec-duplicate",
        recommendation,
    };

    await recordBrainInteraction({
        userId: user._id,
        payload,
        now,
    });

    await recordBrainInteraction({
        userId: user._id,
        payload,
        now: new Date(now.getTime() + 1000),
    });

    const count = await BrainInteraction.countDocuments({
        user: user._id,
    });

    assert.equal(count, 1);

    const signals = await getBehaviorSignals({
        userId: user._id,
        now: new Date(now.getTime() + 2000),
    });

    assert.equal(signals.evidenceCount, 1);
    assert.equal(signals.totals.shown, 1);
});

// -----------------------------------------------------------------------------
// 5. Full recommendation lifecycle
// -----------------------------------------------------------------------------

test("preserves acceptance after recommendation completion", async () => {
    const recommendationId = "lifecycle-1";

    const events = [
        {
            event: "shown",
            offset: 0,
        },
        {
            event: "accepted",
            offset: 1000,
        },
        {
            event: "completed",
            offset: 2000,
        },
    ];

    for (const { event, offset } of events) {
        await recordBrainInteraction({
            userId: user._id,
            payload: {
                event,
                recommendationId,
                recommendation,
            },
            now: new Date(now.getTime() + offset),
        });
    }

    const signals = await getBehaviorSignals({
        userId: user._id,
        now: new Date(now.getTime() + 3000),
    });

    // One recommendation record, three recorded lifecycle events.
    assert.equal(signals.evidenceCount, 1);

    assert.equal(signals.totals.shown, 1);
    assert.equal(signals.totals.accepted, 1);
    assert.equal(signals.totals.completed, 1);

    assert.equal(signals.rates.acceptanceRate, 1);
    assert.equal(signals.rates.followThroughRate, 1);

    assert.equal(signals.byTopic.Arrays.accepted, 1);
    assert.equal(signals.byTopic.Arrays.completed, 1);

    assert.equal(signals.byDifficulty.Hard.completed, 1);
    assert.equal(signals.byCompany.Google.completed, 1);

    assert.deepEqual(signals.dismissedProblemNumbers, []);
});

// -----------------------------------------------------------------------------
// 6. Repeated dismissals
// -----------------------------------------------------------------------------

test("identifies repeated dismissals without interpreting them as topic weakness", async () => {
    const recommendationIds = [
        "dismiss-1",
        "dismiss-2",
    ];

    for (const recommendationId of recommendationIds) {
        await recordBrainInteraction({
            userId: user._id,
            payload: {
                event: "dismissed",
                recommendationId,
                recommendation,
            },
            now,
        });
    }

    const signals = await getBehaviorSignals({
        userId: user._id,
        now: new Date(now.getTime() + 1000),
    });

    assert.equal(signals.evidenceCount, 2);

    assert.equal(signals.totals.shown, 2);
    assert.equal(signals.totals.dismissed, 2);

    assert.equal(signals.rates.dismissalRate, 1);

    // Preserve the legacy list of dismissed problem numbers.
    assert.deepEqual(
        signals.dismissedProblemNumbers,
        [42]
    );

    // Repeated dismissals are identified separately.
    assert.deepEqual(
        signals.repeatedDismissals,
        [
            {
                problemNumber: 42,
                recommendationCount: 2,
                dismissedCount: 2,
            },
        ]
    );

    // Dismissal is behavioral feedback, not evidence of poor ability.
    assert.equal(signals.byTopic.Arrays.dismissed, 2);
    assert.equal(signals.byDifficulty.Hard.dismissed, 2);

    assert.equal(signals.byTopic.Arrays.completed, 0);
});



test("attributes one recommendation to every topic without duplicating overall counts", async () => {
    const multiTopicRecommendation = {
        ...recommendation,
        topic: "Array",
        topics: [
            "Array",
            "Two Pointers",
            "Sliding Window",
            "Array", // duplicate should be removed
        ],
    };

    await recordBrainInteraction({
        userId: user._id,
        payload: {
            event: "shown",
            recommendationId: "multi-topic-rec-1",
            recommendation: multiTopicRecommendation,
        },
        now,
    });

    await recordBrainInteraction({
        userId: user._id,
        payload: {
            event: "completed",
            recommendationId: "multi-topic-rec-1",
            recommendation: multiTopicRecommendation,
        },
        now: new Date(now.getTime() + 1000),
    });

    const signals = await getBehaviorSignals({
        userId: user._id,
        now: new Date(now.getTime() + 2000),
    });

    // One recommendation, not four.
    assert.equal(signals.evidenceCount, 1);
    assert.equal(signals.totals.shown, 1);
    assert.equal(signals.totals.completed, 1);

    // The same recommendation contributes to every associated topic.
    assert.equal(signals.byTopic.Array.completed, 1);
    assert.equal(signals.byTopic["Two Pointers"].completed, 1);
    assert.equal(signals.byTopic["Sliding Window"].completed, 1);

    // Duplicate topic must not multiply attribution.
    assert.equal(signals.byTopic.Array.completed, 1);
});
