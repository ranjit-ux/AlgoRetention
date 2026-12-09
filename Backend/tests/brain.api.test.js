import mongoose from "mongoose";
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import request from "supertest";
import { createTestReplicaSet } from "./helpers/mongoTestServer.js";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Problem from "../src/models/Problem.js";
import RevisionRecord from "../src/models/RevisionRecord.js";
import BrainInteraction from "../src/models/BrainInteraction.js";
import CompanyQuestionMapping from "../src/models/CompanyQuestionMapping.js";
import QuestionCatalog from "../src/models/QuestionCatalog.js";

const JWT_SECRET = "laddr-brain-integration-test-secret";
const REFERENCE_DATE = new Date("2026-11-01T12:00:00.000Z");

let replicaSet;
let user;
let otherUser;

function createToken(owner) {
    return jwt.sign(
        { userId: owner._id.toString() },
        JWT_SECRET,
        { expiresIn: "5m" }
    );
}

async function createUser(suffix) {
    return User.create({
        googleId: `brain-test-${suffix}`,
        name: `Brain Test ${suffix}`,
        email: `brain-test-${suffix}@example.com`,
    });
}

async function createProblem(owner, overrides = {}) {
    return Problem.create({
        user: owner._id,
        title: "Two Sum",
        problemNumber: 1,
        link: "https://leetcode.com/problems/two-sum/",
        difficulty: "Easy",
        topic: "Arrays",
        status: "Solved",
        repetition: 0,
        interval: 1,
        easinessFactor: 2.5,
        revisionCount: 0,
        successfulRevisions: 0,
        failedRevisions: 0,
        nextRevisionDate: new Date("2026-11-10T12:00:00.000Z"),
        ...overrides,
    });
}

async function createReview(owner, problem, quality) {
    return RevisionRecord.create({
        user: owner._id,
        problem: problem._id,
        quality,
        intervalBefore: 1,
        intervalAfter: 3,
        efBefore: 2.5,
        efAfter: 2.5,
        repetitionBefore: 0,
        repetitionAfter: 1,
        revisionDate: REFERENCE_DATE,
        nextRevisionDateAfter: new Date("2026-11-04T12:00:00.000Z"),
    });
}


async function createCatalogQuestion({
    problemNumber,
    title,
    difficulty = "Medium",
    topic = "Arrays",
    topicTags,
}) {
    const tags = topicTags ?? [
        {
            name: topic,
            slug: topic.toLowerCase().replace(/\s+/g, "-"),
        },
    ];

    return QuestionCatalog.create({
        problemNumber,
        title,
        titleSlug: title.toLowerCase().replace(/\s+/g, "-"),
        link: `https://leetcode.com/problems/${title
            .toLowerCase()
            .replace(/\s+/g, "-")}/`,
        difficulty,
        topicTags: tags,
        isPaidOnly: false,
        source: "leetcode",
    });
}


before(async () => {
    process.env.JWT_SECRET = JWT_SECRET;

    replicaSet = await createTestReplicaSet("brain-api");

    await mongoose.connect(replicaSet.getUri(), {
        dbName: "laddr_brain_api_test",
    });

    await Promise.all([
        User.init(),
        Problem.init(),
        RevisionRecord.init(),
        CompanyQuestionMapping.init(),
        QuestionCatalog.init(),
        BrainInteraction.init(),
    ]);
});

beforeEach(async () => {
    await Promise.all([
        User.deleteMany({}),
        Problem.deleteMany({}),
        RevisionRecord.deleteMany({}),
        CompanyQuestionMapping.deleteMany({}),
        QuestionCatalog.deleteMany({}),
        BrainInteraction.deleteMany({}),
    ]);

    [user, otherUser] = await Promise.all([
        createUser("primary"),
        createUser("secondary"),
    ]);
});

after(async () => {
    await mongoose.disconnect();

    if (replicaSet) {
        await replicaSet.stop();
    }
});

test("rejects a Brain request without authentication", async () => {
    const response = await request(app)
        .get("/api/brain/next-action");

    assert.equal(response.status, 401);
    assert.equal(response.body.success, false);
});

test("returns a valid recommendation for an authenticated user with no history", async () => {
    const response = await request(app)
        .get("/api/brain/next-action")
        .set("Authorization", `Bearer ${createToken(user)}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    assert.equal(typeof response.body.version, "string");
    assert.ok(Number.isFinite(Date.parse(response.body.generatedAt)));

    assert.ok(
        response.body.recommendation &&
        typeof response.body.recommendation === "object",
        "Expected a recommendation object"
    );

    assert.ok(
        response.body.summary &&
        typeof response.body.summary === "object",
        "Expected a candidate summary"
    );

    assert.equal(response.body.summary.totalProblems, 0);
    assert.equal(response.body.summary.totalReviews, 0);
});

test("uses only the authenticated user's learning data", async () => {
    await createProblem(user, {
        problemNumber: 1,
        title: "Two Sum",
    });

    await createProblem(otherUser, {
        problemNumber: 42,
        title: "Trapping Rain Water",
        difficulty: "Hard",
        topic: "Arrays",
    });

    const response = await request(app)
        .get("/api/brain/next-action")
        .set("Authorization", `Bearer ${createToken(user)}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.summary.totalProblems, 1);

    assert.equal(
        JSON.stringify(response.body).includes("Trapping Rain Water"),
        false,
        "Response must not expose another user's problem"
    );
});

test("includes persisted revision history in the authenticated user's state", async () => {
    const problem = await createProblem(user);

    await createReview(user, problem, 5);

    const response = await request(app)
        .get("/api/brain/next-action")
        .set("Authorization", `Bearer ${createToken(user)}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.summary.totalProblems, 1);
    assert.equal(response.body.summary.totalReviews, 1);
    assert.equal(response.body.summary.reviewedProblems, 1);
});

test("returns empty target companies for a new user", async () => {
    const response = await request(app)
        .get("/api/brain/target-companies")
        .set("Authorization", `Bearer ${createToken(user)}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.deepEqual(response.body.targetCompanies, []);
});

test("saves and normalizes target companies", async () => {
    const response = await request(app)
        .put("/api/brain/target-companies")
        .set("Authorization", `Bearer ${createToken(user)}`)
        .send({
            targetCompanies: [
                " Google ",
                "Amazon",
                "google",
                " Google",
                "Microsoft ",
            ],
        });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    assert.deepEqual(
        response.body.targetCompanies,
        ["Google", "Amazon", "Microsoft"]
    );

    const persistedUser = await User.findById(user._id).lean();

    assert.deepEqual(
        persistedUser.targetCompanies,
        ["Google", "Amazon", "Microsoft"]
    );
});

test("rejects invalid target-company payloads", async (t) => {
    const invalidPayloads = [
        {
            name: "missing array",
            payload: {},
        },
        {
            name: "non-array value",
            payload: { targetCompanies: "Google" },
        },
        {
            name: "non-string company",
            payload: { targetCompanies: ["Google", 42] },
        },
        {
            name: "empty company name",
            payload: { targetCompanies: ["Google", "   "] },
        },
        {
            name: "company name exceeding 100 characters",
            payload: { targetCompanies: ["A".repeat(101)] },
        },
        {
            name: "more than 20 unique companies",
            payload: {
                targetCompanies: Array.from(
                    { length: 21 },
                    (_, index) => `Company ${index + 1}`
                ),
            },
        },
    ];

    for (const invalidCase of invalidPayloads) {
        await t.test(invalidCase.name, async () => {
            const response = await request(app)
                .put("/api/brain/target-companies")
                .set("Authorization", `Bearer ${createToken(user)}`)
                .send(invalidCase.payload);

            assert.equal(response.status, 400);
            assert.equal(response.body.success, false);
        });
    }

    const persistedUser = await User.findById(user._id).lean();

    assert.deepEqual(persistedUser.targetCompanies, []);
});

test("target-company preferences are isolated between users", async () => {
    const updateResponse = await request(app)
        .put("/api/brain/target-companies")
        .set("Authorization", `Bearer ${createToken(user)}`)
        .send({
            targetCompanies: ["Google"],
        });

    assert.equal(updateResponse.status, 200);

    const otherUserResponse = await request(app)
        .get("/api/brain/target-companies")
        .set("Authorization", `Bearer ${createToken(otherUser)}`);

    assert.equal(otherUserResponse.status, 200);
    assert.deepEqual(otherUserResponse.body.targetCompanies, []);
});

test("recommends a target-company question and excludes already-saved questions", async () => {
    await request(app)
        .put("/api/brain/target-companies")
        .set("Authorization", `Bearer ${createToken(user)}`)
        .send({
            targetCompanies: ["Google"],
        })
        .expect(200);

    // Existing saved problem: question 1.
    const savedProblem = await createProblem(user, {
        problemNumber: 1,
        title: "Two Sum",
        status: "Solved",
        nextRevisionDate: new Date("2099-01-01T12:00:00.000Z"),
    });

    // Give the user review history so the recommendation can progress
    // beyond the "complete your first review" action.
    await createReview(user, savedProblem, 5);

    await CompanyQuestionMapping.create([
        {
            problemNumber: 1,
            title: "Two Sum",
            companies: [
                { company: "Google", frequency: 100 },
            ],
        },
        {
            problemNumber: 2,
            title: "Valid Anagram",
            companies: [
                { company: "Google", frequency: 5 },
            ],
        },
        {
            problemNumber: 3,
            title: "Group Anagrams",
            companies: [
                { company: "Google", frequency: 20 },
            ],
        },
        {
            problemNumber: 4,
            title: "Amazon Exclusive Question",
            companies: [
                { company: "Amazon", frequency: 100 },
            ],
        },
    ]);

    await createCatalogQuestion({
        problemNumber: 1,
        title: "Two Sum",
        difficulty: "Easy",
    });

    await createCatalogQuestion({
        problemNumber: 2,
        title: "Valid Anagram",
        difficulty: "Easy",
        topic: "Hash Table",
    });

    await createCatalogQuestion({
        problemNumber: 3,
        title: "Group Anagrams",
        difficulty: "Medium",
        topic: "Hash Table",
    });

    await createCatalogQuestion({
        problemNumber: 4,
        title: "Amazon Exclusive Question",
        difficulty: "Hard",
    });

    const response = await request(app)
        .get("/api/brain/next-action")
        .set("Authorization", `Bearer ${createToken(user)}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    assert.equal(
        response.body.recommendation.type,
        "practice_company_question"
    );

    // Question 1 is already saved; question 4 is not associated
    // with the user's selected company.
    assert.equal(response.body.recommendation.problemNumber, 3);
    assert.equal(
        response.body.recommendation.title,
        "Practice: Group Anagrams"
    );
    assert.deepEqual(
        response.body.recommendation.companies,
        ["Google"]
    );
    assert.equal(
        response.body.recommendation.companyFrequency,
        20
    );
});

test("changing target companies changes the available recommendation pool", async () => {
    const token = createToken(user);

    await createProblem(user, {
        problemNumber: 1,
        title: "Two Sum",
        status: "Solved",
        nextRevisionDate: new Date("2099-01-01T12:00:00.000Z"),
    }).then((problem) => createReview(user, problem, 5));

    await CompanyQuestionMapping.create([
        {
            problemNumber: 10,
            title: "Google Question",
            companies: [
                { company: "Google", frequency: 10 },
            ],
        },
        {
            problemNumber: 20,
            title: "Amazon Question",
            companies: [
                { company: "Amazon", frequency: 10 },
            ],
        },
    ]);

    await createCatalogQuestion({
        problemNumber: 10,
        title: "Google Question",
    });

    await createCatalogQuestion({
        problemNumber: 20,
        title: "Amazon Question",
    });

    await request(app)
        .put("/api/brain/target-companies")
        .set("Authorization", `Bearer ${token}`)
        .send({ targetCompanies: ["Google"] })
        .expect(200);

    const googleResponse = await request(app)
        .get("/api/brain/next-action")
        .set("Authorization", `Bearer ${token}`);

    assert.equal(googleResponse.status, 200);
    assert.equal(
        googleResponse.body.recommendation.problemNumber,
        10
    );

    await request(app)
        .put("/api/brain/target-companies")
        .set("Authorization", `Bearer ${token}`)
        .send({ targetCompanies: ["Amazon"] })
        .expect(200);

    const amazonResponse = await request(app)
        .get("/api/brain/next-action")
        .set("Authorization", `Bearer ${token}`);

    assert.equal(amazonResponse.status, 200);
    assert.equal(
        amazonResponse.body.recommendation.problemNumber,
        20
    );
});

test("persisted repeated dismissals change the next recommendation only for that user", async () => {
    const userToken = createToken(user);
    const otherUserToken = createToken(otherUser);

    // Configure the same target company for both users.
    for (const token of [userToken, otherUserToken]) {
        await request(app)
            .put("/api/brain/target-companies")
            .set("Authorization", `Bearer ${token}`)
            .send({ targetCompanies: ["Google"] })
            .expect(200);
    }

    // Give both users equivalent learning history.
    for (const owner of [user, otherUser]) {
        const savedProblem = await createProblem(owner, {
            problemNumber: 1,
            title: "Two Sum",
            status: "Solved",
            nextRevisionDate: new Date("2099-01-01T12:00:00.000Z"),
        });

        await createReview(owner, savedProblem, 5);
    }

    // Two equally suitable company questions.
    // Question 42 has a slightly higher frequency and should win initially.
    await CompanyQuestionMapping.create([
        {
            problemNumber: 42,
            title: "Trapping Rain Water",
            companies: [{ company: "Google", frequency: 20 }],
        },
        {
            problemNumber: 11,
            title: "Container With Most Water",
            companies: [{ company: "Google", frequency: 19 }],
        },
    ]);

    await createCatalogQuestion({
        problemNumber: 42,
        title: "Trapping Rain Water",
        difficulty: "Medium",
        topic: "Arrays",
    });

    await createCatalogQuestion({
        problemNumber: 11,
        title: "Container With Most Water",
        difficulty: "Medium",
        topic: "Arrays",
    });

    // Helper: fetch and dismiss one recommendation exposure.
    async function dismissCurrentRecommendation() {
        const response = await request(app)
            .get("/api/brain/next-action")
            .set("Authorization", `Bearer ${userToken}`)
            .expect(200);

        const recommendation = response.body.recommendation;
        const recommendationId = response.body.recommendationId;

        assert.equal(recommendation.type, "practice_company_question");
        assert.ok(recommendationId);

        const payload = {
            recommendationId,
            recommendation: {
                type: recommendation.type,
                problemNumber: recommendation.problemNumber,
                title: recommendation.title,
                topic: recommendation.topic,
                difficulty: recommendation.difficulty,
                companies: recommendation.companies,
            },
        };

        // Record the impression first.
        await request(app)
            .post("/api/brain/interactions")
            .set("Authorization", `Bearer ${userToken}`)
            .send({
                event: "shown",
                ...payload,
            })
            .expect(200);

        // Then record the explicit dismissal.
        await request(app)
            .post("/api/brain/interactions")
            .set("Authorization", `Bearer ${userToken}`)
            .send({
                event: "dismissed",
                ...payload,
            })
            .expect(200);

        return recommendation.problemNumber;
    }

    // First exposure: question 42 should win.
    const firstDismissed = await dismissCurrentRecommendation();
    assert.equal(firstDismissed, 42);

    // Second exposure: a fresh recommendation ID, same question.
    const secondDismissed = await dismissCurrentRecommendation();
    assert.equal(secondDismissed, 42);

    // Verify two distinct persisted dismissal records.
    const persistedInteractions = await BrainInteraction.find({
        user: user._id,
        status: "dismissed",
    }).lean();

    assert.equal(persistedInteractions.length, 2);

    assert.equal(
        new Set(persistedInteractions.map((item) => item.recommendationId)).size,
        2
    );

    // The next recommendation should now favor question 11.
    const nextResponse = await request(app)
        .get("/api/brain/next-action")
        .set("Authorization", `Bearer ${userToken}`)
        .expect(200);

    assert.equal(
        nextResponse.body.recommendation.problemNumber,
        11
    );

    // Verify the behavioral history is not exposed to another user.
    const otherUserBehavior = await request(app)
        .get("/api/brain/behavior")
        .set("Authorization", `Bearer ${otherUserToken}`)
        .expect(200);

    assert.equal(otherUserBehavior.body.behavior.totals.dismissed, 0);
    assert.deepEqual(
        otherUserBehavior.body.behavior.repeatedDismissals,
        []
    );

    // The other user should still receive the original top-ranked question.
    const otherUserRecommendation = await request(app)
        .get("/api/brain/next-action")
        .set("Authorization", `Bearer ${otherUserToken}`)
        .expect(200);

    assert.equal(
        otherUserRecommendation.body.recommendation.problemNumber,
        42
    );
});


test("preserves all topics in an authenticated revision recommendation", async () => {
    await createProblem(user, {
        problemNumber: 100,
        title: "Sliding Window Median",
        topic: "Array",
        topics: [
            "Array",
            "Hash Table",
            "Sliding Window",
            "Heap (Priority Queue)",
        ],
        status: "Forgotten",
    });

    const response = await request(app)
        .get("/api/brain/next-action")
        .set("Authorization", `Bearer ${createToken(user)}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    const action = response.body.recommendation;

    assert.equal(action.type, "revise_problem");

    assert.deepEqual(action.topics, [
        "Array",
        "Hash Table",
        "Sliding Window",
        "Heap (Priority Queue)",
    ]);

    assert.equal(action.topic, "Array");
});




test("preserves all topics in an authenticated weak-problem recommendation", async () => {
    const problem = await createProblem(user, {
        problemNumber: 101,
        title: "Minimum Window Substring",
        topic: "Hash Table",
        topics: [
            "Hash Table",
            "String",
            "Sliding Window",
        ],
        status: "Solved",
        nextRevisionDate: new Date("2099-01-01T12:00:00.000Z"),
    });

    // Quality 3 produces a mastery estimate of 50.
    // Keep the target problem weak.
    await createReview(user, problem, 0);

    // Add stronger performance evidence for the same topics.
    // This raises topic-level mastery while preserving the weak problem.
    for (const problemNumber of [102, 103]) {
        const supportingProblem = await createProblem(user, {
            problemNumber,
            title: `Supporting Problem ${problemNumber}`,
            topic: "Hash Table",
            topics: [
                "Hash Table",
                "String",
                "Sliding Window",
            ],
            status: "Solved",
            nextRevisionDate: new Date("2099-01-01T12:00:00.000Z"),
        });

        await createReview(user, supportingProblem, 5);
    }

    const response = await request(app)
        .get("/api/brain/next-action")
        .set("Authorization", `Bearer ${createToken(user)}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    const action = response.body.recommendation;

    assert.equal(action.type, "practice_weak_problem");
    assert.equal(action.problemNumber, 101);

    assert.deepEqual(action.topics, [
        "Hash Table",
        "String",
        "Sliding Window",
    ]);

    assert.equal(action.topic, "Hash Table");
});



test("preserves all official topic tags in an authenticated company-question recommendation", async () => {
    await request(app)
        .put("/api/brain/target-companies")
        .set("Authorization", `Bearer ${createToken(user)}`)
        .send({ targetCompanies: ["Google"] })
        .expect(200);

    const savedProblem = await createProblem(user, {
        problemNumber: 1,
        title: "Two Sum",
        status: "Solved",
        nextRevisionDate: new Date("2099-01-01T12:00:00.000Z"),
    });

    await createReview(user, savedProblem, 5);

    await CompanyQuestionMapping.create({
        problemNumber: 200,
        title: "Sliding Window Median",
        companies: [
            { company: "Google", frequency: 20 },
        ],
    });

    await createCatalogQuestion({
        problemNumber: 200,
        title: "Sliding Window Median",
        difficulty: "Hard",
        topicTags: [
            { name: "Array", slug: "array" },
            { name: "Hash Table", slug: "hash-table" },
            { name: "Sliding Window", slug: "sliding-window" },
            { name: "Heap (Priority Queue)", slug: "heap-priority-queue" },
        ],
    });

    const response = await request(app)
        .get("/api/brain/next-action")
        .set("Authorization", `Bearer ${createToken(user)}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    const action = response.body.recommendation;

    assert.equal(action.type, "practice_company_question");
    assert.equal(action.problemNumber, 200);

    assert.deepEqual(action.topics, [
        "Array",
        "Hash Table",
        "Sliding Window",
        "Heap (Priority Queue)",
    ]);

    assert.equal(action.topic, "Array");
});
