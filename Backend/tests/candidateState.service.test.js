import mongoose from "mongoose";
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createTestReplicaSet } from "./helpers/mongoTestServer.js";
import User from "../src/models/User.js";
import Problem from "../src/models/Problem.js";
import RevisionRecord from "../src/models/RevisionRecord.js";
import { getCandidateState } from "../src/brain/services/candidateState.service.js";

let replicaSet;
let user;
let otherUser;

const referenceDate = new Date("2026-10-30T12:00:00.000Z");

before(async () => {
    replicaSet = await createTestReplicaSet("candidate-state");

    await mongoose.connect(replicaSet.getUri(), {
        dbName: "laddr_candidate_state_test",
    });

    await Promise.all([
        User.init(),
        Problem.init(),
        RevisionRecord.init(),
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
    ]);

    [user, otherUser] = await Promise.all([
        User.create({
            googleId: "candidate-state-user",
            name: "Candidate",
            email: "candidate@example.com",
        }),
        User.create({
            googleId: "other-candidate",
            name: "Other Candidate",
            email: "other@example.com",
        }),
    ]);
});

async function createProblem(owner, overrides = {}) {
    return Problem.create({
        user: owner._id,
        title: "Two Sum",
        problemNumber: 1,
        difficulty: "Easy",
        topic: "Arrays",
        status: "Solved",
        repetition: 0,
        interval: 1,
        easinessFactor: 2.5,
        revisionCount: 0,
        successfulRevisions: 0,
        failedRevisions: 0,
        retentionScore: 100,
        nextRevisionDate: new Date("2026-11-02T12:00:00.000Z"),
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
        revisionDate: referenceDate,
        nextRevisionDateAfter: new Date("2026-11-02T12:00:00.000Z"),
    });
}

test("loads only the requested user's problems and reviews", async () => {
    const ownProblem = await createProblem(user);
    const otherProblem = await createProblem(otherUser, {
        problemNumber: 2,
        title: "Other User's Problem",
    });

    await createReview(user, ownProblem, 5);
    await createReview(otherUser, otherProblem, 0);

    const state = await getCandidateState({
        userId: user._id,
        now: referenceDate,
    });

    assert.equal(state.summary.totalProblems, 1);
    assert.equal(state.summary.totalReviews, 1);
    assert.equal(state.summary.reviewedProblems, 1);
    assert.equal(state.priorities.length, 1);
    assert.equal(state.priorities[0].title, "Two Sum");
    assert.equal(state.priorities[0].masteryScore, 100);
});

test("returns an unknown mastery estimate for a user without history", async () => {
    await createProblem(user);

    const state = await getCandidateState({
        userId: user._id,
        now: referenceDate,
    });

    assert.equal(state.summary.totalProblems, 1);
    assert.equal(state.summary.totalReviews, 0);
    assert.equal(state.summary.overallMasteryScore, null);
    assert.equal(state.priorities[0].masteryScore, null);
    assert.equal(state.priorities[0].masteryEvidence, "no_history");
});

test("returns an empty candidate state when the user has no records", async () => {
    const state = await getCandidateState({
        userId: user._id,
        now: referenceDate,
    });

    assert.equal(state.summary.totalProblems, 0);
    assert.equal(state.summary.totalReviews, 0);
    assert.equal(state.summary.reviewedProblems, 0);
    assert.equal(state.summary.overallMasteryScore, null);
    assert.deepEqual(state.priorities, []);
    assert.deepEqual(state.topics, []);
});

test("respects the supplied reference date when calculating overdue days", async () => {
    const problem = await createProblem(user, {
        nextRevisionDate: new Date("2026-10-20T12:00:00.000Z"),
    });

    const state = await getCandidateState({
        userId: user._id,
        now: referenceDate,
    });

    const priority = state.priorities.find(
        (item) => item.problemId === problem._id.toString()
    );

    assert.ok(priority, "Expected the problem to appear in priorities");
    assert.equal(priority.overdueDays, 10);
});

test("rejects a missing user ID", async () => {
    await assert.rejects(
        getCandidateState({ now: referenceDate }),
        /userId is required/
    );
});

test("rejects an invalid reference date", async () => {
    await assert.rejects(
        getCandidateState({
            userId: user._id,
            now: new Date("invalid"),
        }),
        /now must be a valid Date/
    );
});
