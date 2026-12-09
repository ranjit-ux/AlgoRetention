
import mongoose from "mongoose";
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";

import { createTestReplicaSet } from "./helpers/mongoTestServer.js";
import User from "../src/models/User.js";
import Problem from "../src/models/Problem.js";
import RevisionRecord from "../src/models/RevisionRecord.js";

import QuestionCatalog from "../src/models/QuestionCatalog.js";
import {
    getAnalyticsOverview,
    AnalyticsServiceError,
} from "../src/services/analytics.service.js";

let replicaSet;
let user;
let otherUser;

const referenceNow = new Date("2026-11-20T12:00:00.000Z");

before(async () => {
    replicaSet = await createTestReplicaSet("analytics");

    await mongoose.connect(replicaSet.getUri(), {
        dbName: "laddr_analytics_test",
    });

    await Promise.all([
        User.init(),
        Problem.init(),
        RevisionRecord.init(),
        QuestionCatalog.init(),
    ]);
});

after(async () => {
    await mongoose.disconnect();

    if (replicaSet) {
        await replicaSet.stop();
    }
});

beforeEach(async () => {
    await Promise.all([
        User.deleteMany({}),
        Problem.deleteMany({}),
        RevisionRecord.deleteMany({}),
        QuestionCatalog.deleteMany({}),
    ]);

    user = await User.create({
        googleId: "analytics-user-1",
        name: "Analytics User",
        email: "analytics@example.com",
    });

    otherUser = await User.create({
        googleId: "analytics-user-2",
        name: "Other User",
        email: "other-analytics@example.com",
    });
});

const createProblem = async ({
    owner = user,
    problemNumber = 1,
    title = "Two Sum",
    difficulty = "Easy",
    topic = "Arrays",
    status = "Solved",
    nextRevisionDate,
    createdAt,
} = {}) => {
    const problem = await Problem.create({
        user: owner._id,
        title,
        problemNumber,
        difficulty,
        topic,
        status,
        nextRevisionDate,
    });

    if (createdAt) {
        await Problem.collection.updateOne(
            { _id: problem._id },
            {
                $set: {
                    createdAt,
                    updatedAt: createdAt,
                },
            }
        );
    }

    return problem;
};

const createReview = async ({
    owner = user,
    problem,
    quality,
    revisionDate,
    idempotencyKey,
} = {}) => {
    return RevisionRecord.create({
        user: owner._id,
        problem: problem._id,
        quality,
        intervalBefore: 1,
        intervalAfter: 2,
        efBefore: 2.5,
        efAfter: 2.6,
        repetitionBefore: 0,
        repetitionAfter: 1,
        revisionDate,
        idempotencyKey,
    });
};

const getOverview = (options = {}) =>
    getAnalyticsOverview({
        userId: user._id,
        now: referenceNow,
        ...options,
    });

test("returns empty analytics for a user with no activity", async () => {
    const result = await getOverview();

    assert.equal(result.inventory.total, 0);
    assert.equal(result.inventory.recordedStatus.solved, 0);
    assert.equal(result.inventory.dueNow, 0);

    assert.equal(result.reviews.total, 0);
    assert.equal(result.reviews.successful, 0);
    assert.equal(result.reviews.forgotten, 0);
    assert.equal(result.reviews.uniqueQuestions, 0);

    assert.equal(result.activity.daysActive, 0);
    assert.deepEqual(result.activity.daily, []);
});

test("calculates current inventory, status, difficulty and official topic counts", async () => {
    await createProblem({
        problemNumber: 1,
        difficulty: "Easy",
        topic: "Wrong User Topic",
        status: "Solved",
        nextRevisionDate: new Date("2026-11-19T00:00:00.000Z"),
    });

    await createProblem({
        problemNumber: 2,
        difficulty: "Medium",
        topic: "Wrong User Topic",
        status: "Needs Revision",
        nextRevisionDate: new Date("2026-11-21T00:00:00.000Z"),
    });

    await createProblem({
        problemNumber: 3,
        difficulty: "Hard",
        topic: "Wrong User Topic",
        status: "Forgotten",
    });

    await QuestionCatalog.create([
        {
            problemNumber: 1,
            title: "Two Sum",
            titleSlug: "two-sum",
            link: "https://leetcode.com/problems/two-sum/",
            difficulty: "Easy",
            topicTags: [{ name: "Arrays", slug: "array" }],
        },
        {
            problemNumber: 2,
            title: "Add Two Numbers",
            titleSlug: "add-two-numbers",
            link: "https://leetcode.com/problems/add-two-numbers/",
            difficulty: "Medium",
            topicTags: [{ name: "Arrays", slug: "array" }],
        },
        {
            problemNumber: 3,
            title: "Binary Tree Inorder Traversal",
            titleSlug: "binary-tree-inorder-traversal",
            link: "https://leetcode.com/problems/binary-tree-inorder-traversal/",
            difficulty: "Hard",
            topicTags: [{ name: "Trees", slug: "tree" }],
        },
    ]);

    const result = await getOverview();

    assert.equal(result.inventory.total, 3);

    assert.deepEqual(result.inventory.recordedStatus, {
        solved: 1,
        needsRevision: 1,
        forgotten: 1,
    });

    assert.deepEqual(result.inventory.difficulty, {
        Easy: 1,
        Medium: 1,
        Hard: 1,
        Unknown: 0,
    });

    assert.deepEqual(result.inventory.topics, [
        { topic: "Arrays", questions: 2 },
        { topic: "Trees", questions: 1 },
    ]);

    assert.equal(result.inventory.dueNow, 1);
});

test("counts successful and forgotten reviews from actual review records", async () => {
    const problem = await createProblem();

    await createReview({
        problem,
        quality: 5,
        revisionDate: new Date("2026-11-17T10:00:00.000Z"),
    });

    await createReview({
        problem,
        quality: 4,
        revisionDate: new Date("2026-11-18T10:00:00.000Z"),
    });

    await createReview({
        problem,
        quality: 3,
        revisionDate: new Date("2026-11-19T10:00:00.000Z"),
    });

    await createReview({
        problem,
        quality: 0,
        revisionDate: new Date("2026-11-20T10:00:00.000Z"),
    });

    const result = await getOverview();

    assert.equal(result.reviews.total, 4);
    assert.equal(result.reviews.successful, 3);
    assert.equal(result.reviews.forgotten, 1);
    assert.equal(result.reviews.uniqueQuestions, 1);
});

test("does not use Problem revisionCount as historical review truth", async () => {
    await createProblem({
        problemNumber: 1,
    });

    const problem = await Problem.findOne({
        user: user._id,
        problemNumber: 1,
    });

    await Problem.updateOne(
        { _id: problem._id },
        {
            $set: {
                revisionCount: 99,
                successfulRevisions: 80,
                failedRevisions: 19,
            },
        }
    );

    const result = await getOverview();

    assert.equal(result.reviews.total, 0);
});

test("isolates inventory and review records by user", async () => {
    const ownProblem = await createProblem({
        problemNumber: 1,
    });

    const foreignProblem = await createProblem({
        owner: otherUser,
        problemNumber: 1,
        title: "Foreign Problem",
    });

    await createReview({
        problem: ownProblem,
        quality: 5,
        revisionDate: new Date("2026-11-19T10:00:00.000Z"),
    });

    await createReview({
        owner: otherUser,
        problem: foreignProblem,
        quality: 0,
        revisionDate: new Date("2026-11-19T10:00:00.000Z"),
    });

    const result = await getOverview();

    assert.equal(result.inventory.total, 1);
    assert.equal(result.reviews.total, 1);
    assert.equal(result.reviews.successful, 1);
    assert.equal(result.reviews.forgotten, 0);
});

test("preserves historical reviews when their problem has been deleted", async () => {
    const problem = await createProblem();

    await createReview({
        problem,
        quality: 5,
        revisionDate: new Date("2026-11-19T10:00:00.000Z"),
    });

    await Problem.deleteOne({ _id: problem._id });

    const result = await getOverview();

    assert.equal(result.inventory.total, 0);
    assert.equal(result.reviews.total, 1);
    assert.equal(result.reviews.successful, 1);
    assert.equal(result.reviews.uniqueQuestions, 1);
});

test("combines additions and reviews into one daily activity entry", async () => {
    const createdAt = new Date("2026-11-19T08:00:00.000Z");

    const problem = await createProblem({
        createdAt,
    });

    await createReview({
        problem,
        quality: 4,
        revisionDate: new Date("2026-11-19T10:00:00.000Z"),
    });

    const result = await getOverview({
        timezone: "UTC",
    });

    assert.equal(result.activity.daysActive, 1);
    assert.equal(result.activity.daily.length, 1);

    assert.deepEqual(result.activity.daily[0], {
        date: "2026-11-19",
        additions: 1,
        reviews: 1,
        successfulReviews: 1,
        forgottenReviews: 0,
    });
});

test("groups daily activity using the requested timezone", async () => {
    const problem = await createProblem();

    await createReview({
        problem,
        quality: 5,
        revisionDate: new Date("2026-11-19T20:00:00.000Z"),
    });

    const result = await getOverview({
        timezone: "Asia/Kolkata",
    });

    assert.equal(result.activity.daysActive, 1);
    assert.equal(result.activity.daily[0].date, "2026-11-20");
});

test("uses an inclusive start and exclusive end for review filtering", async () => {
    const problem = await createProblem();

    await createReview({
        problem,
        quality: 5,
        revisionDate: new Date("2026-11-18T00:00:00.000Z"),
    });

    await createReview({
        problem,
        quality: 4,
        revisionDate: new Date("2026-11-19T00:00:00.000Z"),
    });

    await createReview({
        problem,
        quality: 0,
        revisionDate: new Date("2026-11-20T00:00:00.000Z"),
    });

    const result = await getOverview({
        startDate: "2026-11-19T00:00:00.000Z",
        endDate: "2026-11-20T00:00:00.000Z",
    });

    assert.equal(result.reviews.total, 1);
    assert.equal(result.reviews.successful, 1);
    assert.equal(result.reviews.forgotten, 0);
});

test("filters additions using the selected period", async () => {
    await createProblem({
        problemNumber: 1,
        createdAt: new Date("2026-11-18T10:00:00.000Z"),
    });

    await createProblem({
        problemNumber: 2,
        createdAt: new Date("2026-11-19T10:00:00.000Z"),
    });

    const result = await getOverview({
        startDate: "2026-11-19T00:00:00.000Z",
        endDate: "2026-11-20T00:00:00.000Z",
    });

    // Inventory is current, while activity is period-filtered.
    assert.equal(result.inventory.total, 2);
    assert.equal(result.activity.daysActive, 1);
    assert.equal(result.activity.daily[0].additions, 1);
});


test("classifies a problem due earlier today as due today", async () => {
    await createProblem({
        nextRevisionDate: new Date("2026-11-20T01:00:00.000Z"),
    });

    const result = await getOverview({
        timezone: "Asia/Kolkata",
    });

    assert.equal(result.revisionIntelligence.dueBuckets.dueToday, 1);
    assert.equal(result.revisionIntelligence.dueBuckets.overdue1To7Days, 0);
    assert.equal(result.revisionIntelligence.totals.overdue, 0);
});

test("classifies a problem due yesterday as one day overdue", async () => {
    await createProblem({
        nextRevisionDate: new Date("2026-11-19T17:00:00.000Z"),
    });

    const result = await getOverview({
        timezone: "Asia/Kolkata",
    });

    assert.equal(result.revisionIntelligence.dueBuckets.overdue1To7Days, 1);
    assert.equal(result.revisionIntelligence.overdueQuestions[0].daysOverdue, 1);
});

test("classifies a problem due exactly seven calendar days ago correctly", async () => {
    await createProblem({
        nextRevisionDate: new Date("2026-11-13T12:00:00.000Z"),
    });

    const result = await getOverview({
        timezone: "Asia/Kolkata",
    });

    assert.equal(result.revisionIntelligence.dueBuckets.overdue1To7Days, 1);
    assert.equal(result.revisionIntelligence.dueBuckets.overdue8To30Days, 0);
    assert.equal(result.revisionIntelligence.overdueQuestions[0].daysOverdue, 7);
});

test("classifies a problem due exactly thirty calendar days ahead correctly", async () => {
    await createProblem({
        nextRevisionDate: new Date("2026-12-20T12:00:00.000Z"),
    });

    const result = await getOverview({
        timezone: "Asia/Kolkata",
    });

    assert.equal(result.revisionIntelligence.dueBuckets.dueNext30Days, 1);
    assert.equal(result.revisionIntelligence.dueBuckets.scheduledBeyond30Days, 0);
    assert.equal(result.revisionIntelligence.totals.upcomingWithin30Days, 1);
});


test("uses official catalog topics for overdue and upcoming questions", async () => {
    await createProblem({
        problemNumber: 101,
        title: "Overdue Question",
        topic: "Wrong User Topic",
        nextRevisionDate: new Date("2026-11-19T12:00:00.000Z"),
    });

    await createProblem({
        problemNumber: 102,
        title: "Upcoming Question",
        topic: "Another Wrong Topic",
        nextRevisionDate: new Date("2026-11-21T12:00:00.000Z"),
    });

    await QuestionCatalog.create([
        {
            problemNumber: 101,
            title: "Overdue Question",
            titleSlug: "overdue-question",
            link: "https://leetcode.com/problems/overdue-question/",
            difficulty: "Medium",
            topicTags: [
                { name: "Dynamic Programming", slug: "dynamic-programming" },
                { name: "Array", slug: "array" },
            ],
        },
        {
            problemNumber: 102,
            title: "Upcoming Question",
            titleSlug: "upcoming-question",
            link: "https://leetcode.com/problems/upcoming-question/",
            difficulty: "Medium",
            topicTags: [
                { name: "Graph", slug: "graph" },
            ],
        },
    ]);

    const result = await getOverview({ timezone: "UTC" });

    const overdue = result.revisionIntelligence.overdueQuestions
        .find((item) => item.problemNumber === 101);

    const upcoming = result.revisionIntelligence.upcomingQuestions
        .find((item) => item.problemNumber === 102);

    assert.ok(overdue);
    assert.deepEqual(overdue.topics, ["Dynamic Programming", "Array"]);
    assert.equal(overdue.topic, "Dynamic Programming, Array");

    assert.ok(upcoming);
    assert.deepEqual(upcoming.topics, ["Graph"]);
    assert.equal(upcoming.topic, "Graph");

    assert.equal(overdue.topic.includes("Wrong User Topic"), false);
    assert.equal(upcoming.topic.includes("Another Wrong Topic"), false);
});

test("does not fall back to user-entered topics when catalog metadata is missing", async () => {
    await createProblem({
        problemNumber: 201,
        title: "Unmapped Overdue Question",
        topic: "Fake Topic",
        nextRevisionDate: new Date("2026-11-19T12:00:00.000Z"),
    });

    await createProblem({
        problemNumber: 202,
        title: "Unmapped Upcoming Question",
        topic: "Another Fake Topic",
        nextRevisionDate: new Date("2026-11-21T12:00:00.000Z"),
    });

    const result = await getOverview({ timezone: "UTC" });

    const overdue = result.revisionIntelligence.overdueQuestions
        .find((item) => item.problemNumber === 201);

    const upcoming = result.revisionIntelligence.upcomingQuestions
        .find((item) => item.problemNumber === 202);

    assert.ok(overdue);
    assert.deepEqual(overdue.topics, []);
    assert.equal(overdue.topic, "Unmapped");

    assert.ok(upcoming);
    assert.deepEqual(upcoming.topics, []);
    assert.equal(upcoming.topic, "Unmapped");
});



test("classifies a problem due thirty-one calendar days ahead correctly", async () => {
    await createProblem({
        nextRevisionDate: new Date("2026-12-21T12:00:00.000Z"),
    });

    const result = await getOverview({
        timezone: "Asia/Kolkata",
    });

    assert.equal(result.revisionIntelligence.dueBuckets.scheduledBeyond30Days, 1);
    assert.equal(result.revisionIntelligence.dueBuckets.dueNext30Days, 0);
    assert.equal(result.revisionIntelligence.totals.upcomingWithin30Days, 0);
});

test("classifies due dates using the requested timezone across UTC midnight", async () => {
    // This timestamp is November 19 in UTC but November 20 in India.
    await createProblem({
        nextRevisionDate: new Date("2026-11-19T20:00:00.000Z"),
    });

    const result = await getOverview({
        timezone: "Asia/Kolkata",
    });

    assert.equal(result.revisionIntelligence.dueBuckets.dueToday, 1);
    assert.equal(result.revisionIntelligence.totals.overdue, 0);
});


test("rejects an invalid user ID", async () => {
    await assert.rejects(
        getAnalyticsOverview({
            userId: "invalid-user-id",
        }),
        (error) => {
            assert.ok(error instanceof AnalyticsServiceError);
            assert.equal(error.statusCode, 400);
            return true;
        }
    );
});

test("rejects invalid date input", async () => {
    await assert.rejects(
        getOverview({
            startDate: "not-a-date",
        }),
        (error) => {
            assert.ok(error instanceof AnalyticsServiceError);
            assert.equal(error.statusCode, 400);
            return true;
        }
    );
});

test("rejects a start date that is not earlier than the end date", async () => {
    await assert.rejects(
        getOverview({
            startDate: "2026-11-20T00:00:00.000Z",
            endDate: "2026-11-20T00:00:00.000Z",
        }),
        (error) => {
            assert.ok(error instanceof AnalyticsServiceError);
            assert.equal(error.statusCode, 400);
            return true;
        }
    );
});

test("rejects an invalid timezone", async () => {
    await assert.rejects(
        getOverview({
            timezone: "Invalid/Timezone",
        }),
        (error) => {
            assert.ok(error instanceof AnalyticsServiceError);
            assert.equal(error.statusCode, 400);
            return true;
        }
    );
});
