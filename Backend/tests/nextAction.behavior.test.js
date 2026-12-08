import test from "node:test";
import assert from "node:assert/strict";

import { getNextAction } from "../src/brain/nextAction.js";
import { getCompanyQuestionAction } from "../src/brain/nextAction.js";

const candidateState = {
    priorities: [],
    topics: [],
    summary: {
        totalProblems: 5,
        reviewedProblems: 5,
        overallMasteryScore: 75,
    },
    targetCompanies: ["Google"],
    practiceQuestions: [
        {
            problemNumber: 42,
            title: "Trapping Rain Water",
            difficulty: "Hard",
            topic: "Arrays",
            companies: [
                { company: "Google", frequency: 10 },
            ],
        },
        {
            problemNumber: 11,
            title: "Container With Most Water",
            difficulty: "Medium",
            topic: "Arrays",
            companies: [
                { company: "Google", frequency: 8 },
            ],
        },
    ],
};

test("does not change company ranking without behavior history", () => {
    const baseline = getCompanyQuestionAction(candidateState);
    const withoutHistory = getCompanyQuestionAction(
        candidateState,
        null
    );

    assert.equal(
        withoutHistory.problemNumber,
        baseline.problemNumber
    );
});

test("repeated dismissal downranks only the exact company question", () => {
    const recommendation = getCompanyQuestionAction(
        candidateState,
        {
            repeatedDismissals: [
                {
                    problemNumber: 42,
                    recommendationCount: 2,
                    dismissedCount: 2,
                },
            ],
        }
    );

    assert.equal(recommendation.problemNumber, 11);
    assert.equal(recommendation.dismissalPenalty, 0);
});

test("does not penalize a problem dismissed only once", () => {
    const baseline = getCompanyQuestionAction(candidateState);

    const recommendation = getCompanyQuestionAction(
        candidateState,
        {
            repeatedDismissals: [
                {
                    problemNumber: 42,
                    recommendationCount: 1,
                    dismissedCount: 1,
                },
            ],
        }
    );

    assert.equal(
        recommendation.problemNumber,
        baseline.problemNumber
    );

    assert.equal(recommendation.dismissalPenalty, 0);
});

test("does not let dismissal signals change revision urgency", () => {
    const state = {
        ...candidateState,
        priorities: [
            {
                problemId: "problem-42",
                problemNumber: 42,
                title: "Trapping Rain Water",
                status: "Forgotten",
                overdueDays: 10,
            },
        ],
    };

    const recommendation = getNextAction(state, {
        repeatedDismissals: [
            {
                problemNumber: 42,
                recommendationCount: 3,
                dismissedCount: 3,
            },
        ],
    });

    assert.equal(recommendation.type, "revise_problem");
    assert.equal(recommendation.priorityScore, 110);
});