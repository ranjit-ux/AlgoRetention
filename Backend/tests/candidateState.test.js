import test from "node:test";
import assert from "node:assert/strict";

import { buildCandidateState } from "../src/brain/candidateState.js";

const NOW = new Date("2026-10-30T12:00:00.000Z");

function makeProblem(overrides = {}) {
    return {
        _id: "problem-1",
        title: "Two Sum",
        topic: "Arrays",
        difficulty: "Easy",
        status: "Solved",
        nextRevisionDate: new Date("2026-11-02T12:00:00.000Z"),
        ...overrides,
    };
}

function makeReview(quality, revisionDate, overrides = {}) {
    return {
        problem: "problem-1",
        quality,
        revisionDate: new Date(revisionDate),
        ...overrides,
    };
}

function getMastery(reviews) {
    const state = buildCandidateState({
        problems: [makeProblem()],
        reviews,
        now: NOW,
    });

    return state.priorities[0].masteryScore;
}

test("returns unknown mastery when no reviews exist", () => {
    assert.equal(getMastery([]), null);
});

test("returns mastery based on recorded review outcomes", () => {
    const score = getMastery([
        makeReview(3, "2026-10-01T12:00:00.000Z"),
        makeReview(4, "2026-10-10T12:00:00.000Z"),
        makeReview(5, "2026-10-20T12:00:00.000Z"),
    ]);

    assert.ok(score >= 50 && score <= 100);
});

test("uses review dates rather than array order", () => {
    const reviews = [
        makeReview(3, "2026-10-01T12:00:00.000Z"),
        makeReview(5, "2026-10-20T12:00:00.000Z"),
        makeReview(4, "2026-10-10T12:00:00.000Z"),
    ];

    const reordered = [...reviews].reverse();

    assert.equal(getMastery(reviews), getMastery(reordered));
});

test("ignores reviews belonging to other problems", () => {
    const state = buildCandidateState({
        problems: [makeProblem()],
        reviews: [
            makeReview(5, "2026-10-20T12:00:00.000Z", {
                problem: "another-problem",
            }),
        ],
        now: NOW,
    });

    assert.equal(state.priorities[0].masteryScore, null);
});

test("produces a deterministic result for identical inputs", () => {
    const reviews = [
        makeReview(0, "2026-10-01T12:00:00.000Z"),
        makeReview(5, "2026-10-20T12:00:00.000Z"),
    ];

    assert.equal(getMastery(reviews), getMastery(reviews));
});

test("recent review outcomes outweigh older review outcomes", () => {
    const reviews = [
        makeReview(0, "2026-06-01T12:00:00.000Z"),
        makeReview(0, "2026-06-15T12:00:00.000Z"),
        makeReview(5, "2026-10-25T12:00:00.000Z"),
    ];

    const score = getMastery(reviews);

    // The recent successful review should carry more weight
    // than either older failed review.
    assert.ok(score > 50, `Expected score above 50, received ${score}`);
});

test("gives recent review outcomes more weight than older outcomes", () => {
    const now = new Date("2026-10-30T12:00:00.000Z");

    const problem = {
        _id: "problem-1",
        title: "Test Problem",
        topic: "Arrays",
        difficulty: "Medium",
        status: "Solved",
        nextRevisionDate: new Date("2026-11-01T12:00:00.000Z"),
    };

    const reviews = [
        {
            problem: "problem-1",
            quality: 0,
            revisionDate: new Date("2026-01-01T12:00:00.000Z"),
        },
        {
            problem: "problem-1",
            quality: 5,
            revisionDate: new Date("2026-10-29T12:00:00.000Z"),
        },
    ];

    const state = buildCandidateState({
        problems: [problem],
        reviews,
        now,
    });

    assert.ok(
        state.priorities[0].masteryScore > 50,
        "The recent successful review should outweigh the older failure"
    );
});

test("does not inflate overall candidate counts for multi-topic problems", () => {
    const topics = ["Array", "Hash Table", "Sliding Window"];

    const result = buildCandidateState({
        problems: [
            makeProblem({
                topic: "Array",
                topics,
            }),
        ],
        reviews: [
            makeReview(4, "2026-10-20T12:00:00.000Z"),
        ],
        now: NOW,
    });

    assert.equal(result.summary.totalProblems, 1);
    assert.equal(result.summary.reviewedProblems, 1);
    assert.equal(result.summary.validReviews, 1);

    assert.equal(result.topics.length, 3);

    for (const topic of result.topics) {
        assert.equal(topic.problemCount, 1);
        assert.equal(topic.reviewedProblemCount, 1);
        assert.equal(topic.totalReviews, 1);
    }

    assert.deepEqual(result.priorities[0].topics, topics);
});