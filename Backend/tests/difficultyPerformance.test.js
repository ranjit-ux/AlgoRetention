import test from "node:test";
import assert from "node:assert/strict";

import {
    calculateDifficultyPerformance,
} from "../src/brain/difficultyPerformance.js";

const NOW = new Date("2026-10-31T12:00:00.000Z");

function makeEntry({
    id,
    difficulty,
    qualities = [],
    masteryScore = null,
}) {
    return {
        problem: {
            _id: id,
            difficulty,
        },
        mastery: {
            score: masteryScore,
        },
        reviews: qualities.map((quality, index) => ({
            problem: id,
            quality,
            revisionDate: new Date(
                NOW.getTime() -
                    index * 24 * 60 * 60 * 1000
            ),
        })),
    };
}

test("returns all three difficulty profiles", () => {
    const result =
        calculateDifficultyPerformance([], NOW);

    assert.deepEqual(
        Object.keys(result.byDifficulty),
        ["Easy", "Medium", "Hard"]
    );

    assert.equal(
        result.recommendedPracticeDifficulty,
        "Easy"
    );
});

test("does not invent mastery without review history", () => {
    const result = calculateDifficultyPerformance(
        [
            makeEntry({
                id: "easy-1",
                difficulty: "Easy",
            }),
        ],
        NOW
    );

    const easy = result.byDifficulty.Easy;

    assert.equal(easy.savedProblemCount, 1);
    assert.equal(easy.reviewedProblemCount, 0);
    assert.equal(easy.averageMasteryScore, null);
    assert.equal(easy.failureRate, null);
    assert.equal(easy.evidence, "no_history");
});

test("calculates failure rate from recorded reviews", () => {
    const result = calculateDifficultyPerformance(
        [
            makeEntry({
                id: "easy-1",
                difficulty: "Easy",
                qualities: [0, 4, 5],
                masteryScore: 60,
            }),
        ],
        NOW
    );

    const easy = result.byDifficulty.Easy;

    assert.equal(easy.reviewCount, 3);
    assert.equal(easy.failedReviewCount, 1);
    assert.equal(easy.failureRate, 33);
});

test("calculates mastery across reviewed problems rather than review volume", () => {
    const result = calculateDifficultyPerformance(
        [
            makeEntry({
                id: "medium-1",
                difficulty: "Medium",
                qualities: [5, 5, 5, 5, 5],
                masteryScore: 90,
            }),
            makeEntry({
                id: "medium-2",
                difficulty: "Medium",
                qualities: [3],
                masteryScore: 50,
            }),
        ],
        NOW
    );

    assert.equal(
        result.byDifficulty.Medium.averageMasteryScore,
        70
    );

    assert.equal(
        result.byDifficulty.Medium.reviewCount,
        6
    );

    assert.equal(
        result.byDifficulty.Medium.reviewedProblemCount,
        2
    );

    assert.equal(
        result.byDifficulty.Medium.evidence,
        "limited"
    );
});

test("ignores reviews dated after the reference date", () => {
    const result = calculateDifficultyPerformance(
        [
            {
                ...makeEntry({
                    id: "hard-1",
                    difficulty: "Hard",
                    qualities: [5],
                    masteryScore: 90,
                }),
                reviews: [
                    {
                        problem: "hard-1",
                        quality: 5,
                        revisionDate: new Date(
                            "2026-11-01T12:00:00.000Z"
                        ),
                    },
                ],
            },
        ],
        NOW
    );

    assert.equal(
        result.byDifficulty.Hard.reviewedProblemCount,
        0
    );

    assert.equal(
        result.byDifficulty.Hard.averageMasteryScore,
        null
    );
});

test("rejects invalid input", () => {
    assert.throws(
        () => calculateDifficultyPerformance(null, NOW),
        /problemEntries must be an array/
    );

    assert.throws(
        () => calculateDifficultyPerformance([], new Date("invalid")),
        /now must be a valid Date/
    );
});