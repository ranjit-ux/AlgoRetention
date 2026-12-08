import { calculateTopicMastery } from "./topicMastery.js";
import { calculateDifficultyPerformance, } from "./difficultyPerformance.js";

import {
    BRAIN_VERSION,
    EVIDENCE,
    MASTERY,
} from "./brain.constants.js";

const DAY_MS = 24 * 60 * 60 * 1000;

function isValidDate(value) {
    return value instanceof Date && !Number.isNaN(value.getTime());
}

function getReviewProblemId(review) {
    const problemId = review?.problem?._id ?? review?.problem;

    return problemId == null ? "" : String(problemId);
}

function isValidReviewForProblem(review, problemId, now) {
    if (!review || getReviewProblemId(review) !== String(problemId)) {
        return false;
    }

    if (![0, 3, 4, 5].includes(review.quality)) {
        return false;
    }

    const revisionDate = new Date(review.revisionDate);

    return (
        !Number.isNaN(revisionDate.getTime()) &&
        revisionDate <= now
    );
}

function classifyEvidence(reviewCount) {
    if (reviewCount === 0) return EVIDENCE.NO_HISTORY;

    if (reviewCount < MASTERY.MIN_REVIEWS_FOR_ESTIMATE) {
        return EVIDENCE.LIMITED;
    }

    if (reviewCount < 8) return EVIDENCE.MODERATE;

    return EVIDENCE.STRONG;
}

function normalizeCompany(value) {
    return String(value ?? "").trim().toLowerCase();
}

function rankPracticeQuestions(questions, targetCompanies) {
    const targetSet = new Set(
        targetCompanies
            .filter((company) => typeof company === "string")
            .map(normalizeCompany)
            .filter(Boolean)
    );

    return questions
        .filter((question) => Number.isSafeInteger(question.problemNumber))
        .map((question) => {
            const matchingCompanies = (question.companies ?? [])
                .filter((item) =>
                    targetSet.has(normalizeCompany(item.company))
                )
                .map((item) => ({
                    company: item.company,
                    frequency: Math.max(0, Number(item.frequency) || 0),
                }));

            const companyFrequency = matchingCompanies.reduce(
                (sum, item) => sum + item.frequency,
                0
            );

            return {
                ...question,
                matchingCompanies,
                companyFrequency,
                relevanceScore: companyFrequency > 0
                    ? Math.round(100 * (1 - Math.exp(-companyFrequency / 10)))
                    : 0,
            };
        })
        .filter((question) =>
            targetSet.size === 0 || question.matchingCompanies.length > 0
        )
        .sort(
            (a, b) =>
                b.relevanceScore - a.relevanceScore ||
                a.problemNumber - b.problemNumber
        );
}

function getMasteryEstimate(problem, reviews, now) {
    const problemId = String(problem._id);

    const validReviews = reviews
        .filter((review) => {
            const reviewProblemId = String(
                review.problem?._id ?? review.problem
            );

            if (reviewProblemId !== problemId) {
                return false;
            }

            if (![0, 3, 4, 5].includes(review.quality)) {
                return false;
            }

            const date = new Date(review.revisionDate);

            return !Number.isNaN(date.getTime()) && date <= now;
        })
        .sort(
            (a, b) =>
                new Date(a.revisionDate).getTime() -
                new Date(b.revisionDate).getTime()
        );

    if (validReviews.length === 0) {
        return {
            score: null,
            evidence: EVIDENCE.NO_HISTORY,
            reason: "No valid revision history is available.",
        };
    }

    const outcomeScores = {
        0: 0,
        3: 50,
        4: 80,
        5: 100,
    };

    const halfLifeMs = 30 * DAY_MS;

    let weightedScore = 0;
    let totalWeight = 0;

    for (const review of validReviews) {
        const reviewDate = new Date(review.revisionDate);

        const ageMs = Math.max(
            0,
            now.getTime() - reviewDate.getTime()
        );

        const weight = Math.pow(0.5, ageMs / halfLifeMs);

        weightedScore += outcomeScores[review.quality] * weight;
        totalWeight += weight;
    }

    return {
        score: totalWeight > 0
            ? Math.round(weightedScore / totalWeight)
            : null,
        evidence: classifyEvidence(validReviews.length),
        reason:
            "Estimate reflects recorded revision outcomes weighted by elapsed time. It is a heuristic, not a calibrated probability of recall.",
    };
}

/**
 * Builds a candidate learning state from problems and revision records.
 * This function does not query or mutate the database.
 */
export function buildCandidateState({
    problems = [],
    reviews = [],
    now = new Date(),
    targetCompanies = [],
    practiceQuestions = [],
} = {}) {
    if (!Array.isArray(problems)) {
        throw new TypeError("problems must be an array.");
    }

    if (!Array.isArray(reviews)) {
        throw new TypeError("reviews must be an array.");
    }

    if (!isValidDate(now)) {
        throw new TypeError("now must be a valid Date.");
    }

    if (!Array.isArray(targetCompanies)) {
        throw new TypeError("targetCompanies must be an array.");
    }

    if (!Array.isArray(practiceQuestions)) {
        throw new TypeError("practiceQuestions must be an array.");
    }

    const normalizedTargetCompanies = [
        ...new Set(
            targetCompanies
                .filter((company) => typeof company === "string")
                .map((company) => company.trim())
                .filter(Boolean)
        ),
    ];

    const rankedPracticeQuestions = rankPracticeQuestions(
        practiceQuestions,
        normalizedTargetCompanies
    );

    const reviewsByProblem = new Map();

    for (const review of reviews) {
        const rawProblemId = review.problem?._id ?? review.problem;

        if (rawProblemId == null) continue;

        const problemId = String(rawProblemId);

        if (!reviewsByProblem.has(problemId)) {
            reviewsByProblem.set(problemId, []);
        }

        reviewsByProblem.get(problemId).push(review);
    }

    const problemEntries = problems.map((problem) => {
        const problemId = String(problem._id);

        const rawProblemReviews =
            reviewsByProblem.get(problemId) || [];

        const validProblemReviews = rawProblemReviews
            .filter((review) =>
                isValidReviewForProblem(review, problemId, now)
            )
            .sort(
                (a, b) =>
                    new Date(a.revisionDate).getTime() -
                    new Date(b.revisionDate).getTime()
            );

        return {
            problem,
            reviews: validProblemReviews,
            mastery: getMasteryEstimate(
                problem,
                validProblemReviews,
                now
            ),
        };
    });

    const reviewedProblems = problemEntries.filter(
        (entry) =>
            entry.mastery.score !== null &&
            Number.isFinite(entry.mastery.score)
    );

    const masteryScores = reviewedProblems
        .map((entry) => entry.mastery.score)
        .filter(
            (score) =>
                typeof score === "number" &&
                Number.isFinite(score)
        );

    const overallMastery = masteryScores.length > 0
        ? Math.round(
            masteryScores.reduce((sum, score) => sum + score, 0) /
            masteryScores.length
        )
        : null;

    const priorities = problemEntries
        .map((entry) => {
            const problem = entry.problem;

            const nextRevisionDate = problem.nextRevisionDate
                ? new Date(problem.nextRevisionDate)
                : null;

            const hasValidNextDate =
                nextRevisionDate &&
                !Number.isNaN(nextRevisionDate.getTime());

            const overdueDays =
                hasValidNextDate && nextRevisionDate < now
                    ? Math.floor(
                        (now.getTime() - nextRevisionDate.getTime()) /
                        DAY_MS
                    )
                    : 0;

            const failedReviewCount = entry.reviews.filter(
                (review) => review.quality === 0
            ).length;

            let reason = "No urgent revision is currently scheduled.";

            if (problem.status === "Forgotten") {
                reason =
                    "This problem is marked as forgotten and should be reviewed.";
            } else if (overdueDays > 0) {
                reason =
                    `The scheduled revision is overdue by ${overdueDays} day(s).`;
            } else if (problem.status === "Needs Revision") {
                reason =
                    "This problem is marked as needing revision.";
            }

            return {
                problemId: String(problem._id),
                problemNumber: problem.problemNumber,
                title: problem.title,
                topic: problem.topic || "Uncategorized",
                topics: Array.isArray(problem.topics) && problem.topics.length > 0
                    ? problem.topics
                    : problem.topic
                        ? [problem.topic]
                        : [],
                difficulty: problem.difficulty,
                status: problem.status,
                masteryScore: entry.mastery.score,
                masteryEvidence: entry.mastery.evidence,
                failedReviewCount,
                overdueDays,
                nextRevisionAt: hasValidNextDate
                    ? nextRevisionDate
                    : null,
                reason,
            };
        })
        .sort((a, b) => {
            const forgottenDifference =
                Number(b.status === "Forgotten") -
                Number(a.status === "Forgotten");

            return (
                forgottenDifference ||
                b.overdueDays - a.overdueDays ||
                a.title.localeCompare(b.title)
            );
        });

    const topics = calculateTopicMastery(problemEntries);

    const difficultyPerformance = calculateDifficultyPerformance(problemEntries,now);

    const validReviewCount = problemEntries.reduce(
        (total, entry) => total + entry.reviews.length,
        0
    );

    return {
        version: BRAIN_VERSION,
        generatedAt: new Date(now.getTime()),

        summary: {
            totalProblems: problems.length,
            reviewedProblems: reviewedProblems.length,
            totalReviews: reviews.length,
            validReviews: validReviewCount,
            overallMasteryScore: overallMastery,
            masteryEvidence: classifyEvidence(reviews.length),
        },

        topics,
        priorities,
        difficultyPerformance,

        targetCompanies: normalizedTargetCompanies,
        practiceQuestions: rankedPracticeQuestions,

        limitations: [
            "Mastery is a heuristic derived from recorded revision quality, not a calibrated probability of recall.",
            "Solving speed, hint dependence, solution exposure, and transfer ability are not recorded by the current schema.",
            "Company associations alone do not establish interview readiness.",
        ],
    };
}