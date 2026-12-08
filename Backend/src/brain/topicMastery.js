
import { EVIDENCE, MASTERY } from "./brain.constants.js";

/**
 * Resolve all unique topics associated with a problem.
 * The legacy topic field remains a fallback for older records.
 */
function getProblemTopics(problem) {
    const sourceTopics =
        Array.isArray(problem?.topics) && problem.topics.length > 0
            ? problem.topics
            : [problem?.topic];

    const uniqueTopics = new Map();

    for (const value of sourceTopics) {
        const topic = String(value ?? "").trim();

        if (!topic) continue;

        const key = topic.toLowerCase();

        if (!uniqueTopics.has(key)) {
            uniqueTopics.set(key, topic);
        }
    }

    return [...uniqueTopics.values()];
}

/**
 * Estimates topic-level mastery from recorded revision outcomes.
 *
 * A problem contributes evidence to every associated topic.
 * It remains one problem in overall candidate statistics.
 *
 * This is a heuristic, not a calibrated probability of interview success.
 */
export function calculateTopicMastery(problemEntries = []) {
    if (!Array.isArray(problemEntries)) {
        throw new TypeError("problemEntries must be an array.");
    }

    const now = new Date();
    const groups = new Map();

    for (const entry of problemEntries) {
        const problem = entry?.problem ?? entry;
        const topics = getProblemTopics(problem);

        if (topics.length === 0) continue;

        const masteryScore =
            entry?.mastery?.score ??
            entry?.masteryScore ??
            null;

        const reviewCount = Array.isArray(entry?.reviews)
            ? entry.reviews.length
            : Number(entry?.reviewCount) || 0;

        const hasValidMasteryScore =
            typeof masteryScore === "number" &&
            Number.isFinite(masteryScore);

        const nextRevisionDate = problem.nextRevisionDate
            ? new Date(problem.nextRevisionDate)
            : null;

        const isOverdue =
            nextRevisionDate &&
            !Number.isNaN(nextRevisionDate.getTime()) &&
            nextRevisionDate < now;

        // One problem contributes once to each distinct associated topic.
        for (const topic of topics) {
            const key = topic.toLowerCase();

            if (!groups.has(key)) {
                groups.set(key, {
                    topic,
                    problemCount: 0,
                    reviewedProblemCount: 0,
                    scores: [],
                    totalReviews: 0,
                    forgottenProblems: 0,
                    overdueProblems: 0,
                });
            }

            const group = groups.get(key);

            group.problemCount += 1;
            group.totalReviews += Math.max(0, reviewCount);

            if (hasValidMasteryScore) {
                group.reviewedProblemCount += 1;
                group.scores.push(masteryScore);
            }

            if (problem.status === "Forgotten") {
                group.forgottenProblems += 1;
            }

            if (isOverdue) {
                group.overdueProblems += 1;
            }
        }
    }

    return [...groups.values()]
        .map((group) => {
            const score = group.scores.length
                ? Math.round(
                    group.scores.reduce((sum, value) => sum + value, 0) /
                    group.scores.length
                )
                : null;

            let evidence = EVIDENCE.NO_HISTORY;

            if (group.reviewedProblemCount > 0) {
                if (
                    group.reviewedProblemCount <
                    MASTERY.MIN_REVIEWS_FOR_ESTIMATE
                ) {
                    evidence = EVIDENCE.LIMITED;
                } else if (group.reviewedProblemCount < 8) {
                    evidence = EVIDENCE.MODERATE;
                } else {
                    evidence = EVIDENCE.STRONG;
                }
            }

            const weaknessScore =
                (score === null ? 25 : 100 - score) +
                group.forgottenProblems * 20 +
                group.overdueProblems * 8;

            return {
                topic: group.topic,
                score,
                masteryScore: score,
                problemCount: group.problemCount,
                totalProblems: group.problemCount,
                reviewedProblemCount: group.reviewedProblemCount,
                reviewedProblems: group.reviewedProblemCount,
                reviewCount: group.totalReviews,
                totalReviews: group.totalReviews,
                evidence,
                forgottenProblems: group.forgottenProblems,
                overdueProblems: group.overdueProblems,
                weaknessScore: Math.round(weaknessScore),
                reason: score === null
                    ? "There is not enough recorded review evidence to estimate topic mastery."
                    : `Estimated from recorded outcomes across ${group.reviewedProblemCount} reviewed problem(s).`,
            };
        })
        .sort(
            (a, b) =>
                b.weaknessScore - a.weaknessScore ||
                a.topic.localeCompare(b.topic)
        );
}
