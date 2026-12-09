import { test } from "node:test";
import assert from "node:assert/strict";

import {
    buildBehaviorProfile,
} from "../src/brain/behaviorProfile.js";

test("returns an empty profile for a new user", () => {
    const profile = buildBehaviorProfile([]);

    assert.equal(profile.evidenceCount, 0);
    assert.equal(profile.totals.shown, 0);
    assert.equal(profile.rates.acceptanceRate, null);
    assert.equal(profile.rates.followThroughRate, null);
    assert.equal(profile.rates.dismissalRate, null);
    assert.deepEqual(profile.repeatedDismissals, []);
});

test("calculates acceptance and follow-through from event timestamps", () => {
    const interactions = [
        {
            status: "completed",
            recommendationType: "revise_problem",
            topic: "Arrays",
            acceptedAt: new Date(),
            completedAt: new Date(),
            problemNumber: 1,
        },
        {
            status: "accepted",
            recommendationType: "revise_problem",
            topic: "Arrays",
            acceptedAt: new Date(),
            problemNumber: 2,
        },
        {
            status: "shown",
            recommendationType: "practice_weak_topic",
            topic: "Graphs",
            problemNumber: 3,
        },
    ];

    const profile = buildBehaviorProfile(interactions);

    assert.equal(profile.evidenceCount, 3);
    assert.equal(profile.totals.accepted, 2);
    assert.equal(profile.totals.completed, 1);

    assert.equal(profile.rates.acceptanceRate, 2 / 3);
    assert.equal(profile.rates.followThroughRate, 1 / 2);

    assert.equal(profile.byTopic.Arrays.accepted, 2);
    assert.equal(profile.byTopic.Arrays.completed, 1);
    assert.equal(profile.byTopic.Graphs.accepted, 0);
});

test("does not treat shown recommendations as dismissed", () => {
    const profile = buildBehaviorProfile([
        {
            status: "shown",
            recommendationType: "practice_weak_topic",
            topic: "Dynamic Programming",
            problemNumber: 10,
        },
    ]);

    assert.equal(profile.totals.dismissed, 0);
    assert.equal(profile.rates.dismissalRate, 0);
    assert.deepEqual(profile.repeatedDismissals, []);
});

test("counts dismissed events using timestamps even after status changes", () => {
    const profile = buildBehaviorProfile([
        {
            status: "completed",
            recommendationType: "revise_problem",
            topic: "Trees",
            acceptedAt: new Date(),
            completedAt: new Date(),
            dismissedAt: new Date(),
            problemNumber: 20,
        },
    ]);

    assert.equal(profile.totals.accepted, 1);
    assert.equal(profile.totals.completed, 1);
    assert.equal(profile.totals.dismissed, 1);
});

test("identifies repeated dismissals for the same problem", () => {
    const profile = buildBehaviorProfile([
        {
            status: "dismissed",
            problemNumber: 42,
            dismissedAt: new Date(),
        },
        {
            status: "dismissed",
            problemNumber: 42,
            dismissedAt: new Date(),
        },
        {
            status: "shown",
            problemNumber: 43,
        },
    ]);

    assert.deepEqual(profile.repeatedDismissals, [
        {
            problemNumber: 42,
            recommendationCount: 2,
            dismissedCount: 2,
        },
    ]);
});

test("identifies repeated recommendation exposure separately from dismissal", () => {
    const profile = buildBehaviorProfile([
        {
            status: "shown",
            problemNumber: 100,
        },
        {
            status: "accepted",
            acceptedAt: new Date(),
            problemNumber: 100,
        },
    ]);

    assert.deepEqual(profile.repeatedRecommendations, [
        {
            problemNumber: 100,
            recommendationCount: 2,
            dismissedCount: 0,
        },
    ]);

    assert.deepEqual(profile.repeatedDismissals, []);
});

test("groups behavior by recommendation type and topic", () => {
    const profile = buildBehaviorProfile([
        {
            status: "completed",
            recommendationType: "revise_problem",
            topic: "Arrays",
            acceptedAt: new Date(),
            completedAt: new Date(),
        },
        {
            status: "dismissed",
            recommendationType: "practice_weak_topic",
            topic: "Graphs",
            dismissedAt: new Date(),
        },
    ]);

    assert.equal(profile.byType.revise_problem.completed, 1);
    assert.equal(profile.byType.practice_weak_topic.dismissed, 1);

    assert.equal(profile.byTopic.Arrays.completed, 1);
    assert.equal(profile.byTopic.Graphs.dismissed, 1);
});

test("handles completion without a recorded acceptance separately", () => {
    const profile = buildBehaviorProfile([
        {
            status: "completed",
            completedAt: new Date(),
            problemNumber: 7,
        },
    ]);

    assert.equal(profile.totals.completed, 1);
    assert.equal(profile.totals.completedWithoutAcceptance, 1);
    assert.equal(profile.rates.followThroughRate, null);
});

test("rejects non-array input", () => {
    assert.throws(
        () => buildBehaviorProfile({}),
        /interactions must be an array/
    );
});