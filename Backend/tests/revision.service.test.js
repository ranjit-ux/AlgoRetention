import mongoose from "mongoose";
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createTestReplicaSet } from "./helpers/mongoTestServer.js";
import User from "../src/models/User.js";
import Problem from "../src/models/Problem.js";
import RevisionRecord from "../src/models/RevisionRecord.js";
import {
    recordRevision,
    RevisionServiceError,
} from "../src/services/revision.service.js";

let replicaSet;
let user;
let problem;

const referenceDate = new Date("2026-10-30T10:00:00.000Z");

before(async () => {
    replicaSet = await createTestReplicaSet("revision");

    await mongoose.connect(replicaSet.getUri(), {
        dbName: "laddr_revision_test",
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

    user = await User.create({
        googleId: "test-google-id",
        name: "Test User",
        email: "test@example.com",
    });

    problem = await Problem.create({
        user: user._id,
        title: "Two Sum",
        problemNumber: 1,
        difficulty: "Easy",
        topic: "Arrays",
        repetition: 0,
        interval: 1,
        easinessFactor: 2.5,
        revisionCount: 0,
        successfulRevisions: 0,
        failedRevisions: 0,
        retentionScore: 100,
    });
});

test("successful review updates the problem and creates one record", async () => {
    const result = await recordRevision({
        userId: user._id,
        problemId: problem._id,
        quality: 4,
        currentDate: referenceDate,
    });

    const updatedProblem = await Problem.findById(problem._id);
    const records = await RevisionRecord.find({
        user: user._id,
        problem: problem._id,
    });

    assert.equal(records.length, 1);
    assert.equal(updatedProblem.revisionCount, 1);
    assert.equal(updatedProblem.successfulRevisions, 1);
    assert.equal(updatedProblem.failedRevisions, 0);
    assert.equal(updatedProblem.repetition, 1);

    assert.equal(
        updatedProblem.lastRevisionDate.getTime(),
        referenceDate.getTime()
    );

    assert.equal(
        records[0].revisionDate.getTime(),
        referenceDate.getTime()
    );

    assert.equal(result.revision.quality, 4);
});

test("invalid quality is rejected without writing data", async () => {
    await assert.rejects(
        recordRevision({
            userId: user._id,
            problemId: problem._id,
            quality: 2,
            currentDate: referenceDate,
        }),
        (error) => {
            assert.ok(error instanceof RevisionServiceError);
            assert.equal(error.statusCode, 400);
            return true;
        }
    );

    const updatedProblem = await Problem.findById(problem._id);

    assert.equal(updatedProblem.revisionCount, 0);
    assert.equal(
        await RevisionRecord.countDocuments({ problem: problem._id }),
        0
    );
});

test("a problem belonging to another user cannot be reviewed", async () => {
    const otherUser = await User.create({
        googleId: "other-google-id",
        name: "Other User",
        email: "other@example.com",
    });

    await assert.rejects(
        recordRevision({
            userId: otherUser._id,
            problemId: problem._id,
            quality: 4,
            currentDate: referenceDate,
        }),
        (error) => {
            assert.ok(error instanceof RevisionServiceError);
            assert.equal(error.statusCode, 404);
            return true;
        }
    );

    assert.equal(
        await RevisionRecord.countDocuments({ problem: problem._id }),
        0
    );
});

test("failed revision-record persistence rolls back the problem update", async () => {
    const originalSave = RevisionRecord.prototype.save;

    try {
        RevisionRecord.prototype.save = async function () {
            throw new Error("Forced revision persistence failure");
        };

        await assert.rejects(
            recordRevision({
                userId: user._id,
                problemId: problem._id,
                quality: 4,
                currentDate: referenceDate,
            }),
            (error) => {
                assert.ok(error instanceof RevisionServiceError);
                assert.equal(error.statusCode, 500);
                return true;
            }
        );
    } finally {
        RevisionRecord.prototype.save = originalSave;
    }

    const updatedProblem = await Problem.findById(problem._id);

    assert.equal(updatedProblem.revisionCount, 0);
    assert.equal(updatedProblem.successfulRevisions, 0);
    assert.equal(updatedProblem.repetition, 0);

    assert.equal(
        await RevisionRecord.countDocuments({ problem: problem._id }),
        0
    );
});

test("two concurrent reviews preserve both updates and records", async () => {
    await Promise.all([
        recordRevision({
            userId: user._id,
            problemId: problem._id,
            quality: 4,
            currentDate: referenceDate,
        }),
        recordRevision({
            userId: user._id,
            problemId: problem._id,
            quality: 5,
            currentDate: new Date(
                referenceDate.getTime() + 1000
            ),
        }),
    ]);

    const updatedProblem = await Problem.findById(problem._id);

    const records = await RevisionRecord.find({
        user: user._id,
        problem: problem._id,
    });

    assert.equal(records.length, 2);
    assert.equal(updatedProblem.revisionCount, 2);
    assert.equal(updatedProblem.successfulRevisions, 2);
    assert.equal(updatedProblem.failedRevisions, 0);
    assert.equal(updatedProblem.repetition, 2);
});

test("retrying the same idempotency key does not create a duplicate revision", async () => {
    const input = {
        userId: user._id,
        problemId: problem._id,
        quality: 4,
        idempotencyKey: "review-retry-test-001",
    };

    const first = await recordRevision(input);
    const second = await recordRevision(input);

    assert.equal(first.idempotentReplay, false);
    assert.equal(second.idempotentReplay, true);

    const records = await RevisionRecord.find({
        user: user._id,
        idempotencyKey: input.idempotencyKey,
    });

    assert.equal(records.length, 1);
    assert.equal(
        second.revision.nextRevisionDate.toISOString(),
        first.revision.nextRevisionDate.toISOString()
    );
});

test("reusing an idempotency key for a different review returns a conflict", async () => {
    const input = {
        userId: user._id,
        problemId: problem._id,
        quality: 4,
        idempotencyKey: "review-conflict-test-001",
    };

    await recordRevision(input);

    await assert.rejects(
        recordRevision({ ...input, quality: 3 }),
        (error) => error.statusCode === 409
    );

    const records = await RevisionRecord.find({
        user: user._id,
        idempotencyKey: input.idempotencyKey,
    });

    assert.equal(records.length, 1);
});

test("concurrent requests with the same idempotency key create exactly one revision", async () => {
    const input = {
        userId: user._id,
        problemId: problem._id,
        quality: 4,
        idempotencyKey: "concurrent-review-test-001",
        currentDate: referenceDate,
    };

    const [first, second] = await Promise.all([
        recordRevision(input),
        recordRevision(input),
    ]);

    // Exactly one request should create the revision.
    assert.equal(
        [first, second].filter((result) => !result.idempotentReplay).length,
        1
    );

    // The other request should replay the original result.
    assert.equal(
        [first, second].filter((result) => result.idempotentReplay).length,
        1
    );

    // Both callers should receive the same revision outcome.
    assert.equal(
        first.revision.nextRevisionDate.toISOString(),
        second.revision.nextRevisionDate.toISOString()
    );

    const records = await RevisionRecord.find({
        user: user._id,
        idempotencyKey: input.idempotencyKey,
    });

    const updatedProblem = await Problem.findById(problem._id);

    assert.equal(records.length, 1);
    assert.equal(updatedProblem.revisionCount, 1);
    assert.equal(updatedProblem.successfulRevisions, 1);
    assert.equal(updatedProblem.failedRevisions, 0);
});
