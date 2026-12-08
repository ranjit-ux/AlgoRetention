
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

const JWT_SECRET = "laddr-analytics-integration-test-secret";

let replicaSet;
let user;
let otherUser;

const REFERENCE_DATE = new Date("2026-11-20T12:00:00.000Z");

function createToken(owner) {
    return jwt.sign(
        { userId: owner._id.toString() },
        JWT_SECRET,
        { expiresIn: "5m" }
    );
}

async function createUser(suffix) {
    return User.create({
        googleId: `analytics-api-${suffix}`,
        name: `Analytics User ${suffix}`,
        email: `analytics-api-${suffix}@example.com`,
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
        revisionCount: 0,
        successfulRevisions: 0,
        failedRevisions: 0,
        nextRevisionDate: new Date("2026-11-19T12:00:00.000Z"),
        ...overrides,
    });
}

async function createReview(owner, problem, quality, revisionDate = REFERENCE_DATE) {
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
        revisionDate,
        nextRevisionDateAfter: new Date("2026-11-23T12:00:00.000Z"),
    });
}

before(async () => {
    process.env.JWT_SECRET = JWT_SECRET;

    replicaSet = await createTestReplicaSet("analytics-api");

    await mongoose.connect(replicaSet.getUri(), {
        dbName: "laddr_analytics_api_test",
    });

    await Promise.all([
        User.init(),
        Problem.init(),
        RevisionRecord.init(),
    ]);
});

beforeEach(async () => {
    await Promise.all([
        User.deleteMany({}),
        Problem.deleteMany({}),
        RevisionRecord.deleteMany({}),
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

test("rejects an Analytics request without authentication", async () => {
    const response = await request(app)
        .get("/api/analytics");

    assert.equal(response.status, 401);
    assert.equal(response.body.success, false);
});

test("returns analytics for an authenticated user with no history", async () => {
    const response = await request(app)
        .get("/api/analytics")
        .set("Authorization", `Bearer ${createToken(user)}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    assert.equal(response.body.data.inventory.total, 0);
    assert.equal(response.body.data.reviews.total, 0);
    assert.equal(response.body.data.activity.daysActive, 0);
});

test("returns the authenticated user's inventory and review history", async () => {
    const problem = await createProblem(user);

    await createReview(user, problem, 5);
    await createReview(
        user,
        problem,
        0,
        new Date("2026-11-19T12:00:00.000Z")
    );

    const response = await request(app)
        .get("/api/analytics")
        .set("Authorization", `Bearer ${createToken(user)}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    const data = response.body.data;

    assert.equal(data.inventory.total, 1);
    assert.equal(data.reviews.total, 2);
    assert.equal(data.reviews.successful, 1);
    assert.equal(data.reviews.forgotten, 1);
    assert.equal(data.reviews.uniqueQuestions, 1);
});

test("uses only the authenticated user's learning data", async () => {
    await createProblem(user, {
        problemNumber: 1,
        title: "Two Sum",
    });

    const foreignProblem = await createProblem(otherUser, {
        problemNumber: 42,
        title: "Trapping Rain Water",
        difficulty: "Hard",
        topic: "Arrays",
    });

    await createReview(otherUser, foreignProblem, 0);

    const response = await request(app)
        .get("/api/analytics")
        .set("Authorization", `Bearer ${createToken(user)}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.data.inventory.total, 1);
    assert.equal(response.body.data.reviews.total, 0);

    assert.equal(
        JSON.stringify(response.body).includes("Trapping Rain Water"),
        false
    );
});

test("does not allow a query userId to override authenticated identity", async () => {
    await createProblem(user, {
        problemNumber: 1,
    });

    await createProblem(otherUser, {
        problemNumber: 42,
        title: "Foreign Problem",
    });

    const response = await request(app)
        .get(`/api/analytics?userId=${otherUser._id}`)
        .set("Authorization", `Bearer ${createToken(user)}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.data.inventory.total, 1);
});

test("accepts date range and timezone query parameters", async () => {
    const problem = await createProblem(user);

    await createReview(
        user,
        problem,
        5,
        new Date("2026-11-18T12:00:00.000Z")
    );

    await createReview(
        user,
        problem,
        0,
        new Date("2026-11-19T12:00:00.000Z")
    );

    const response = await request(app)
        .get("/api/analytics")
        .query({
            startDate: "2026-11-19T00:00:00.000Z",
            endDate: "2026-11-20T00:00:00.000Z",
            timezone: "Asia/Kolkata",
        })
        .set("Authorization", `Bearer ${createToken(user)}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    assert.equal(response.body.data.reviews.total, 1);
    assert.equal(response.body.data.reviews.successful, 0);
    assert.equal(response.body.data.reviews.forgotten, 1);

    assert.equal(
        response.body.data.period.timezone,
        "Asia/Kolkata"
    );
});

test("rejects an invalid start date", async () => {
    const response = await request(app)
        .get("/api/analytics")
        .query({
            startDate: "invalid-date",
        })
        .set("Authorization", `Bearer ${createToken(user)}`);

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
});

test("rejects an invalid timezone", async () => {
    const response = await request(app)
        .get("/api/analytics")
        .query({
            timezone: "Invalid/Timezone",
        })
        .set("Authorization", `Bearer ${createToken(user)}`);

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
});

test("rejects an invalid date range", async () => {
    const response = await request(app)
        .get("/api/analytics")
        .query({
            startDate: "2026-11-20T00:00:00.000Z",
            endDate: "2026-11-19T00:00:00.000Z",
        })
        .set("Authorization", `Bearer ${createToken(user)}`);

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
});

test("preserves historical review analytics for deleted problems", async () => {
    const problem = await createProblem(user);

    await createReview(user, problem, 4);

    await Problem.deleteOne({
        _id: problem._id,
        user: user._id,
    });

    const response = await request(app)
        .get("/api/analytics")
        .set("Authorization", `Bearer ${createToken(user)}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.data.inventory.total, 0);
    assert.equal(response.body.data.reviews.total, 1);
    assert.equal(response.body.data.reviews.successful, 1);
});

test("does not expose another user's analytics through period filters", async () => {
    const ownProblem = await createProblem(user);
    const foreignProblem = await createProblem(otherUser, {
        problemNumber: 99,
        title: "Foreign Question",
    });

    await createReview(user, ownProblem, 5);
    await createReview(otherUser, foreignProblem, 0);

    const response = await request(app)
        .get("/api/analytics")
        .query({
            startDate: "2026-11-01T00:00:00.000Z",
            endDate: "2026-12-01T00:00:00.000Z",
        })
        .set("Authorization", `Bearer ${createToken(user)}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.data.reviews.total, 1);
    assert.equal(response.body.data.reviews.successful, 1);
    assert.equal(response.body.data.reviews.forgotten, 0);
});
