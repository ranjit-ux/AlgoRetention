import test from "node:test";
import assert from "node:assert/strict";

import { calculateTopicMastery } from "../src/brain/topicMastery.js";

test("groups problems by topic and calculates average mastery", () => {
    const result = calculateTopicMastery([
        { problem: { topic: "Arrays", status: "Solved" }, masteryScore: 80, reviewCount: 3 },
        { problem: { topic: "Arrays", status: "Solved" }, masteryScore: 60, reviewCount: 2 },
        { problem: { topic: "Graphs", status: "Solved" }, masteryScore: 40, reviewCount: 4 },
    ]);

    const arrays = result.find((item) => item.topic === "Arrays");

    assert.equal(arrays.totalProblems, 2);
    assert.equal(arrays.masteryScore, 70);
    assert.equal(arrays.totalReviews, 5);
});

test("prioritizes weaker topics", () => {
    const result = calculateTopicMastery([
        { problem: { topic: "Arrays", status: "Solved" }, masteryScore: 90 },
        { problem: { topic: "Graphs", status: "Forgotten" }, masteryScore: 30 },
    ]);

    assert.equal(result[0].topic, "Graphs");
});

test("handles topics without mastery evidence", () => {
    const result = calculateTopicMastery([
        { problem: { topic: "Dynamic Programming", status: "Solved" } },
    ]);

    assert.equal(result[0].masteryScore, null);
    assert.equal(result[0].evidence, "no_history");
});

test("ignores entries without a topic", () => {
    const result = calculateTopicMastery([
        { problem: { status: "Solved" }, masteryScore: 90 },
    ]);

    assert.deepEqual(result, []);
});

test("rejects non-array input", () => {
    assert.throws(
        () => calculateTopicMastery(null),
        /problemEntries must be an array/
    );
});



test("attributes one problem's mastery evidence to every topic", () => {
    const result = calculateTopicMastery([
        {
            problem: {
                topic: "Array",
                topics: ["Array", "Graph Theory", "DFS"],
                status: "Solved",
            },
            masteryScore: 80,
            reviewCount: 3,
        },
    ]);

    assert.equal(result.length, 3);

    for (const topic of result) {
        assert.equal(topic.problemCount, 1);
        assert.equal(topic.reviewedProblemCount, 1);
        assert.equal(topic.masteryScore, 80);
        assert.equal(topic.totalReviews, 3);
    }
});

test("deduplicates topics case-insensitively", () => {
    const result = calculateTopicMastery([
        {
            problem: {
                topics: ["Array", "array", " ARRAY ", "Graph Theory"],
            },
            masteryScore: 70,
            reviewCount: 2,
        },
    ]);

    assert.equal(result.length, 2);

    const arrayTopic = result.find(
        (item) => item.topic === "Array"
    );

    assert.equal(arrayTopic.problemCount, 1);
    assert.equal(arrayTopic.totalReviews, 2);
});

test("uses legacy primary topic when topics array is empty", () => {
    const result = calculateTopicMastery([
        {
            problem: {
                topic: "Arrays",
                topics: [],
            },
            masteryScore: 75,
            reviewCount: 2,
        },
    ]);

    assert.equal(result.length, 1);
    assert.equal(result[0].topic, "Arrays");
    assert.equal(result[0].masteryScore, 75);
});
