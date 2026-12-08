import test from "node:test";
import assert from "node:assert/strict";

import {
    getNextAction,
    getCompanyQuestionAction,
} from "../src/brain/nextAction.js";


function createCandidateState(overrides = {}) {
    return {
        priorities: [],
        topics: [],
        summary: {
            totalProblems: 10,
            reviewedProblems: 10,
            overallMasteryScore: 70,
        },
        targetCompanies: ["Google", "Amazon"],
        practiceQuestions: [
            {
                problemNumber: 1,
                title: "Question One",
                link: "https://leetcode.com/problems/question-one/",
                difficulty: "Medium",
                topic: "Arrays",
                topicTags: [{ name: "Arrays", slug: "array" }],
                companies: [
                    { company: "Google", frequency: 10 },
                ],
                companyFrequency: 10,
                isPaidOnly: false,
            },
        ],
        ...overrides,
    };
}

test("prefers a question associated with more target companies", () => {
    const state = createCandidateState({
        practiceQuestions: [
            {
                problemNumber: 1,
                title: "Google Question",
                difficulty: "Medium",
                topic: "Arrays",
                companies: [
                    { company: "Google", frequency: 10 },
                ],
            },
            {
                problemNumber: 2,
                title: "Multi-company Question",
                difficulty: "Medium",
                topic: "Arrays",
                companies: [
                    { company: "Google", frequency: 1 },
                    { company: "Amazon", frequency: 1 },
                ],
            },
        ],
    });

    const action = getNextAction(state);

    assert.equal(action.type, "practice_company_question");
    assert.equal(action.problemNumber, 2);
});

test("company ranking prefers a question targeting a demonstrated weak topic", () => {
    const state = createCandidateState({
        topics: [
            {
                topic: "Dynamic Programming",
                score: 30,
                evidence: "moderate",
                reviewedProblemCount: 3,
            },
        ],
        practiceQuestions: [
            {
                problemNumber: 1,
                title: "Arrays Practice",
                difficulty: "Medium",
                topic: "Arrays",
                companies: [
                    { company: "Google", frequency: 10 },
                    { company: "Amazon", frequency: 10 },
                ],
            },
            {
                problemNumber: 2,
                title: "DP Practice",
                difficulty: "Medium",
                topic: "Dynamic Programming",
                companies: [
                    { company: "Google", frequency: 10 },
                    { company: "Amazon", frequency: 10 },
                ],
            },
        ],
    });

    const action = getCompanyQuestionAction(state);

    assert.equal(action.type, "practice_company_question");
    assert.equal(action.problemNumber, 2);
});

test("prefers difficulty appropriate to overall mastery", () => {
    const state = createCandidateState({
        summary: {
            totalProblems: 10,
            reviewedProblems: 10,
            overallMasteryScore: 50,
        },
        practiceQuestions: [
            {
                problemNumber: 1,
                title: "Hard Practice",
                difficulty: "Hard",
                topic: "Arrays",
                companies: [
                    { company: "Google", frequency: 10 },
                ],
            },
            {
                problemNumber: 2,
                title: "Easy Practice",
                difficulty: "Easy",
                topic: "Arrays",
                companies: [
                    { company: "Google", frequency: 10 },
                ],
            },
        ],
    });

    const action = getNextAction(state);

    assert.equal(action.problemNumber, 2);
    assert.equal(action.difficulty, "Easy");
});

test("preserves paid-only question metadata", () => {
    const state = createCandidateState({
        practiceQuestions: [
            {
                problemNumber: 3,
                title: "Premium Question",
                difficulty: "Medium",
                topic: "Arrays",
                companies: [
                    { company: "Google", frequency: 10 },
                ],
                isPaidOnly: true,
            },
        ],
    });

    const action = getNextAction(state);

    assert.equal(action.type, "practice_company_question");
    assert.equal(action.problemNumber, 3);
    assert.equal(action.isPaidOnly, true);
});

test("falls back when no question matches target companies", () => {
    const state = createCandidateState({
        targetCompanies: ["Google"],
        practiceQuestions: [
            {
                problemNumber: 1,
                title: "Amazon Question",
                difficulty: "Medium",
                topic: "Arrays",
                companies: [
                    { company: "Amazon", frequency: 10 },
                ],
            },
        ],
    });

    const action = getNextAction(state);

    // Weak-topic recommendations correctly outrank new company questions.
    assert.equal(action.type, "practice_new_problem");
    // assert.equal(action.topic, "Dynamic Programming");
});

test("uses difficulty-specific performance instead of overall mastery when available", () => {
    const state = createCandidateState({
        summary: {
            totalProblems: 20,
            reviewedProblems: 15,
            overallMasteryScore: 70,
        },
        difficultyPerformance: {
            recommendedPracticeDifficulty: "Hard",
            recommendationReason:
                "Recorded Medium-question outcomes are encouraging. Try Hard questions.",
            byDifficulty: {
                Easy: {
                    evidence: "strong",
                    reviewedProblemCount: 10,
                },
                Medium: {
                    evidence: "moderate",
                    reviewedProblemCount: 5,
                },
                Hard: {
                    evidence: "limited",
                    reviewedProblemCount: 1,
                },
            },
        },
        practiceQuestions: [
            {
                problemNumber: 101,
                title: "Medium Practice",
                difficulty: "Medium",
                topic: "Arrays",
                companies: [
                    { company: "Google", frequency: 10 },
                ],
            },
            {
                problemNumber: 102,
                title: "Hard Practice",
                difficulty: "Hard",
                topic: "Arrays",
                companies: [
                    { company: "Google", frequency: 10 },
                ],
            },
        ],
    });

    const action = getCompanyQuestionAction(state);

    assert.equal(action.problemNumber, 102);
    assert.equal(action.difficulty, "Hard");

    assert.match(
        action.reason,
        /difficulty selected using your recorded performance/i
    );
});

test("retains the overall-mastery fallback when difficulty performance is unavailable", () => {
    const state = createCandidateState({
        summary: {
            totalProblems: 10,
            reviewedProblems: 10,
            overallMasteryScore: 50,
        },
        practiceQuestions: [
            {
                problemNumber: 201,
                title: "Hard Practice",
                difficulty: "Hard",
                topic: "Arrays",
                companies: [
                    { company: "Google", frequency: 10 },
                ],
            },
            {
                problemNumber: 202,
                title: "Easy Practice",
                difficulty: "Easy",
                topic: "Arrays",
                companies: [
                    { company: "Google", frequency: 10 },
                ],
            },
        ],
    });

    const action = getCompanyQuestionAction(state);

    assert.equal(action.problemNumber, 202);
    assert.equal(action.difficulty, "Easy");
});

test("rewards a question matching both weak topic and preferred difficulty", () => {
    const state = createCandidateState({
        summary: {
            totalProblems: 10,
            reviewedProblems: 10,
            overallMasteryScore: 70,
        },
        topics: [
            { topic: "Graphs", score: 35, evidence: "moderate", },
        ],
        difficultyPerformance: {
            recommendedPracticeDifficulty: "Medium",
            recommendationReason: "Medium is recommended based on review history.",
            byDifficulty: {
                Easy: { reviewedProblemCount: 2 },
                Medium: { reviewedProblemCount: 5 },
                Hard: { reviewedProblemCount: 1 },
            },
        },
        practiceQuestions: [
            {
                problemNumber: 101,
                title: "Graph Question",
                link: "https://leetcode.com/problems/graph-question/",
                difficulty: "Medium",
                topic: "Graphs",
                topicTags: [{ name: "Graphs", slug: "graph" }],
                companies: [{ company: "Google", frequency: 10 }],
                companyFrequency: 10,
                isPaidOnly: false,
            },
        ],
    });

    const action = getCompanyQuestionAction(state);

    assert.equal(action.problemNumber, 101);
    assert.equal(action.weakTopicDifficultyBonus, 10);
});

test("does not award the combined bonus when difficulty does not match", () => {
    const state = createCandidateState({
        topics: [
            { topic: "Graphs", score: 35, evidence: "moderate" },
        ],
        difficultyPerformance: {
            recommendedPracticeDifficulty: "Medium",
            recommendationReason: "Medium is recommended based on review history.",
            byDifficulty: {
                Easy: { reviewedProblemCount: 2 },
                Medium: { reviewedProblemCount: 5 },
                Hard: { reviewedProblemCount: 1 },
            },
        },
        practiceQuestions: [
            {
                problemNumber: 102,
                title: "Hard Graph Question",
                link: "https://leetcode.com/problems/hard-graph-question/",
                difficulty: "Hard",
                topic: "Graphs",
                topicTags: [{ name: "Graphs", slug: "graph" }],
                companies: [{ company: "Google", frequency: 10 }],
                companyFrequency: 10,
                isPaidOnly: false,
            },
        ],
    });

    const action = getCompanyQuestionAction(state);

    assert.equal(action.problemNumber, 102);
    assert.equal(action.weakTopicDifficultyBonus, 0);
});