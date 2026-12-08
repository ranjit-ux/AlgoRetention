import test from "node:test";
import assert from "node:assert/strict";

import { getNextAction } from "../src/brain/nextAction.js";

function makeState({
    priorities = [],
    topics = [],
    totalProblems = priorities.length,
    reviewedProblems = priorities.filter(
        (problem) => problem.masteryScore !== null &&
            problem.masteryScore !== undefined
    ).length,
} = {}) {
    return {
        version: "test",
        summary: {
            totalProblems,
            reviewedProblems,
            totalReviews: reviewedProblems,
            overallMasteryScore: null,
            masteryEvidence: "limited",
        },
        priorities,
        topics,
    };
}

function makeProblem(overrides = {}) {
    return {
        problemId: "problem-1",
        title: "Two Sum",
        topic: "Arrays",
        difficulty: "Easy",
        masteryScore: 80,
        masteryEvidence: "moderate",
        retentionRisk: "low",
        overdueDays: 0,
        reason: "No significant overdue or failure signal is available.",
        ...overrides,
    };
}

test("suggests adding a problem for a new user", () => {
    const action = getNextAction(makeState());

    assert.equal(action.type, "add_first_problem");
    assert.equal(action.problemId, null);
});

test("forgotten problems take priority over ordinary revisions", () => {
    const state = makeState({
        priorities: [
            makeProblem({
                problemId: "overdue",
                title: "Ordinary overdue problem",
                overdueDays: 10,
                status: "Solved",
            }),
            makeProblem({
                problemId: "forgotten",
                title: "Forgotten problem",
                status: "Forgotten",
                reason: "The problem has a recorded forgetting outcome.",
            }),
        ],
    });

    const action = getNextAction(state);

    assert.equal(action.type, "revise_problem");
    assert.equal(action.problemId, "forgotten");
});

test("prioritizes a long-overdue problem over a recently overdue one", () => {
    const state = makeState({
        priorities: [
            makeProblem({
                problemId: "recent",
                title: "Recently overdue",
                retentionRisk: "medium",
                overdueDays: 1,
            }),
            makeProblem({
                problemId: "old",
                title: "Long overdue",
                retentionRisk: "high",
                overdueDays: 10,
            }),
        ],
    });

    assert.equal(getNextAction(state).problemId, "old");
});

test("recommends extra practice for a low mastery estimate", () => {
    const state = makeState({
        priorities: [
            makeProblem({
                masteryScore: 30,
                masteryEvidence: "moderate",
            }),
        ],
    });

    const action = getNextAction(state);

    assert.equal(action.type, "practice_weak_problem");
    assert.equal(action.problemId, "problem-1");
    assert.match(action.reason, /30\/100/);
});

test("recommends practice for a weak topic", () => {
    const state = makeState({
        priorities: [
            makeProblem({
                masteryScore: 80,
            }),
        ],
        topics: [
            {
                topic: "Graphs",
                score: 35,
                evidence: "moderate",
            },
        ],
    });

    const action = getNextAction(state);

    assert.equal(action.type, "practice_weak_topic");
    assert.equal(action.topic, "Graphs");
});

test("does not invent a mastery score when no review evidence exists", () => {
    const state = makeState({
        priorities: [
            makeProblem({
                masteryScore: null,
                masteryEvidence: "no_history",
            }),
        ],
        reviewedProblems: 0,
    });

    const action = getNextAction(state);

    assert.equal(action.type, "complete_first_review");
    assert.equal(action.evidence, "no_history");
});

test("repeated calls produce the same recommendation", () => {
    const state = makeState({
        priorities: [
            makeProblem({
                problemId: "b",
                title: "Problem B",
                retentionRisk: "medium",
                overdueDays: 2,
            }),
            makeProblem({
                problemId: "a",
                title: "Problem A",
                retentionRisk: "medium",
                overdueDays: 2,
            }),
        ],
    });

    assert.deepEqual(
        getNextAction(state),
        getNextAction(state)
    );
});

test("rejects an invalid candidate state", () => {
    assert.throws(
        () => getNextAction(null),
        /valid candidate state/
    );
});

test("every recommendation includes evidence and confidence metadata", () => {
    const states = [
        makeState(),
        makeState({
            priorities: [
                makeProblem({
                    retentionRisk: "critical",
                    masteryEvidence: "limited",
                }),
            ],
        }),
        makeState({
            priorities: [
                makeProblem({
                    retentionRisk: "high",
                    overdueDays: 3,
                }),
            ],
        }),
        makeState({
            priorities: [
                makeProblem({
                    masteryScore: 30,
                    masteryEvidence: "strong",
                }),
            ],
        }),
        makeState({
            priorities: [
                makeProblem({
                    masteryScore: 80,
                }),
            ],
            topics: [
                {
                    topic: "Graphs",
                    score: 35,
                    evidence: "moderate",
                },
            ],
        }),
        makeState({
            priorities: [
                makeProblem({
                    masteryScore: null,
                    masteryEvidence: "no_history",
                }),
            ],
            reviewedProblems: 0,
        }),
        makeState({
            priorities: [
                makeProblem({
                    masteryScore: 80,
                }),
            ],
        }),
    ];

    for (const state of states) {
        const action = getNextAction(state);

        assert.ok(action.recommendationEvidence);
        assert.ok(action.recommendationConfidence);

        assert.ok(
            ["none", "limited", "moderate", "strong"].includes(
                action.recommendationEvidence.level
            )
        );

        assert.ok(
            ["low", "moderate", "high"].includes(
                action.recommendationConfidence.level
            )
        );

        assert.equal(
            typeof action.recommendationEvidence.reason,
            "string"
        );

        assert.equal(
            typeof action.recommendationConfidence.meaning,
            "string"
        );
    }
});

test("revision confidence does not imply strong mastery evidence", () => {
    const state = makeState({
        priorities: [
            makeProblem({
                overdueDays: 5,
                masteryScore: 40,
                masteryEvidence: "limited",
            }),
        ],
    });

    const action = getNextAction(state);

    assert.equal(action.type, "revise_problem");

    // Revision urgency and mastery evidence are independent.
    assert.equal(action.recommendationConfidence.level, "high");
    assert.equal(action.evidence, "limited");
});

test("weak-topic confidence reflects its own evidence strength", () => {
    const state = makeState({
        priorities: [
            makeProblem({
                masteryScore: 80,
            }),
        ],
        topics: [
            {
                topic: "Graphs",
                score: 35,
                evidence: "limited",
            },
        ],
    });

    const action = getNextAction(state);

    assert.equal(action.type, "practice_weak_topic");
    assert.equal(action.recommendationEvidence.level, "limited");
    assert.equal(action.recommendationConfidence.level, "low");
});


test("repeated failures increase critical recovery priority", () => {
    const candidateState = {
        summary: {
            totalProblems: 2,
            reviewedProblems: 2,
        },
        topics: [],
        priorities: [
            {
                problemId: "problem-a",
                title: "Problem A",
                topic: "Arrays",
                retentionRisk: "critical",
                failedReviewCount: 0,
                overdueDays: 0,
                masteryScore: 70,
                masteryEvidence: "strong",
            },
            {
                problemId: "problem-b",
                title: "Problem B",
                topic: "Arrays",
                retentionRisk: "critical",
                failedReviewCount: 3,
                overdueDays: 0,
                masteryScore: 30,
                masteryEvidence: "strong",
            },
        ],
    };

    const action = getNextAction(candidateState);

    assert.equal(action.problemId, "problem-b");
});

test("weak topic practice considers the amount of reviewed evidence", () => {
    const candidateState = {
        summary: {
            totalProblems: 1,
            reviewedProblems: 1,
        },
        priorities: [
            {
                problemId: "problem-a",
                title: "Problem A",
                topic: "Arrays",
                retentionRisk: "low",
                overdueDays: 0,
                masteryScore: 75,
                masteryEvidence: "strong",
            },
        ],
        topics: [
            {
                topic: "Dynamic Programming",
                score: 40,
                reviewedProblemCount: 4,
                evidence: "strong",
            },
        ],
    };

    const action = getNextAction(candidateState);

    assert.equal(action.type, "practice_weak_topic");
    assert.equal(action.topic, "Dynamic Programming");
});


test("every recommendation returns a topics array", () => {
    const states = [
        // First problem
        makeState(),

        // Revision
        makeState({
            priorities: [
                makeProblem({
                    topics: ["Array", "Hash Table"],
                    overdueDays: 5,
                }),
            ],
        }),

        // Weak problem
        makeState({
            priorities: [
                makeProblem({
                    topics: ["Array", "Hash Table"],
                    masteryScore: 30,
                }),
            ],
        }),

        // Weak topic
        makeState({
            priorities: [
                makeProblem({ masteryScore: 80 }),
            ],
            topics: [
                {
                    topic: "Graphs",
                    score: 35,
                    evidence: "moderate",
                },
            ],
        }),

        // First review
        makeState({
            priorities: [
                makeProblem({
                    topics: ["Array", "Hash Table"],
                    masteryScore: null,
                    masteryEvidence: "no_history",
                }),
            ],
            reviewedProblems: 0,
        }),
    ];

    for (const state of states) {
        const action = getNextAction(state);

        assert.ok(
            Array.isArray(action.topics),
            `${action.type} must return a topics array`
        );

        assert.ok(
            action.topics.every((topic) => typeof topic === "string")
        );
    }
});


test("revision recommendation preserves all problem topics", () => {
    const topics = ["Array", "Hash Table", "Sliding Window"];

    const action = getNextAction(
        makeState({
            priorities: [
                makeProblem({
                    topics,
                    overdueDays: 5,
                }),
            ],
        })
    );

    assert.equal(action.type, "revise_problem");
    assert.deepEqual(action.topics, topics);
});


test("weak problem recommendation preserves all problem topics", () => {
    const topics = ["Array", "Two Pointers", "Sorting"];

    const action = getNextAction(
        makeState({
            priorities: [
                makeProblem({
                    topics,
                    masteryScore: 30,
                }),
            ],
        })
    );

    assert.equal(action.type, "practice_weak_problem");
    assert.deepEqual(action.topics, topics);
});


test("weak topic recommendation returns its topic as a topics array", () => {
    const action = getNextAction(
        makeState({
            priorities: [
                makeProblem({ masteryScore: 80 }),
            ],
            topics: [
                {
                    topic: "Dynamic Programming",
                    score: 40,
                    evidence: "strong",
                },
            ],
        })
    );

    assert.equal(action.type, "practice_weak_topic");
    assert.equal(action.topic, "Dynamic Programming");
    assert.deepEqual(action.topics, ["Dynamic Programming"]);
});


test("company question recommendation preserves all official topic tags", () => {
    const candidateState = {
        summary: {
            totalProblems: 1,
            reviewedProblems: 1,
            totalReviews: 3,
            overallMasteryScore: 80,
        },

        priorities: [
            makeProblem({
                masteryScore: 80,
                overdueDays: 0,
            }),
        ],

        topics: [],

        targetCompanies: ["Google"],

        practiceQuestions: [
            {
                problemNumber: 42,
                title: "Trapping Rain Water",
                topic: "Array",
                topicTags: [
                    "Array",
                    "Two Pointers",
                    { name: "Dynamic Programming" },
                ],
                difficulty: "Hard",
                companies: [
                    {
                        company: "Google",
                        frequency: 5,
                    },
                ],
            },
        ],
    };

    const action = getNextAction(candidateState);

    assert.equal(action.type, "practice_company_question");

    assert.deepEqual(action.topics, [
        "Array",
        "Two Pointers",
        "Dynamic Programming",
    ]);
});