import { EVIDENCE } from "./brain.constants.js";

const VALID_DIFFICULTIES = ["Easy", "Medium", "Hard"];
const VALID_QUALITIES = new Set([0, 3, 4, 5]);

const OUTCOME_SCORES = Object.freeze({
    0: 0,
    3: 50,
    4: 80,
    5: 100,
});

function classifyEvidence(reviewedProblemCount) {
    if (reviewedProblemCount === 0) {
        return EVIDENCE.NO_HISTORY;
    }

    if (reviewedProblemCount < 3) {
        return EVIDENCE.LIMITED;
    }

    if (reviewedProblemCount < 8) {
        return EVIDENCE.MODERATE;
    }

    return EVIDENCE.STRONG;
}

function getValidReviews(reviews, now) {
    return reviews.filter((review) => {
        if (!VALID_QUALITIES.has(review.quality)) {
            return false;
        }

        const date = new Date(review.revisionDate);

        return (
            !Number.isNaN(date.getTime()) &&
            date <= now
        );
    });
}

function buildDifficultyProfile(
    difficulty,
    problemEntries,
    now
) {
    const entries = problemEntries.filter(
        (entry) =>
            entry.problem.difficulty === difficulty
    );

    const reviewedEntries = entries
        .map((entry) => ({
            ...entry,
            validReviews: getValidReviews(
                entry.reviews,
                now
            ),
        }))
        .filter(
            (entry) => entry.validReviews.length > 0
        );

    const allReviews = reviewedEntries.flatMap(
        (entry) => entry.validReviews
    );

    const masteryScores = reviewedEntries
        .map((entry) => entry.mastery.score)
        .filter(
            (score) =>
                typeof score === "number" &&
                Number.isFinite(score)
        );

    // Each reviewed problem contributes equally.
    // Repeatedly reviewing one problem does not give it
    // extra weight in the average mastery estimate.
    const averageMasteryScore =
        masteryScores.length > 0
            ? Math.round(
                  masteryScores.reduce(
                      (sum, score) => sum + score,
                      0
                  ) / masteryScores.length
              )
            : null;

    const failedReviews = allReviews.filter(
        (review) => review.quality === 0
    ).length;

    const failureRate =
        allReviews.length > 0
            ? Math.round(
                  (failedReviews / allReviews.length) *
                      100
              )
            : null;

    const averageOutcomeScore =
        allReviews.length > 0
            ? Math.round(
                  allReviews.reduce(
                      (sum, review) =>
                          sum +
                          OUTCOME_SCORES[review.quality],
                      0
                  ) / allReviews.length
              )
            : null;

    return {
        difficulty,
        savedProblemCount: entries.length,
        reviewedProblemCount: reviewedEntries.length,
        reviewCount: allReviews.length,
        averageMasteryScore: averageMasteryScore,
        averageOutcomeScore,
        failedReviewCount: failedReviews,
        failureRate,
        evidence: classifyEvidence(
            reviewedEntries.length
        ),
    };
}

/**
 * Builds a difficulty-specific performance profile.
 *
 * Scores are heuristics derived from recorded review
 * outcomes. They are not probabilities of solving a
 * new interview problem.
 */
export function calculateDifficultyPerformance(
    problemEntries,
    now = new Date()
) {
    if (!Array.isArray(problemEntries)) {
        throw new TypeError(
            "problemEntries must be an array."
        );
    }

    if (
        !(now instanceof Date) ||
        Number.isNaN(now.getTime())
    ) {
        throw new TypeError(
            "now must be a valid Date."
        );
    }

    const profiles = VALID_DIFFICULTIES.map(
        (difficulty) =>
            buildDifficultyProfile(
                difficulty,
                problemEntries,
                now
            )
    );

    const byDifficulty = Object.fromEntries(
        profiles.map((profile) => [
            profile.difficulty,
            profile,
        ])
    );

    const sufficientlySupported = profiles.filter(
        (profile) =>
            profile.reviewedProblemCount >= 3
    );

    let recommendedPracticeDifficulty = "Easy";
    let recommendationReason =
        "There is not enough review history to personalize difficulty yet. Start with Easy questions and build evidence.";

    // Prefer strengthening a difficulty where the user
    // has demonstrated repeated difficulty.
    const weakDifficulty = sufficientlySupported
        .filter(
            (profile) =>
                profile.averageMasteryScore !== null &&
                (
                    profile.averageMasteryScore < 65 ||
                    profile.failureRate >= 30
                )
        )
        .sort(
            (a, b) =>
                (a.averageMasteryScore ?? 101) -
                    (b.averageMasteryScore ?? 101) ||
                b.failureRate - a.failureRate
        )[0];

    if (weakDifficulty) {
        recommendedPracticeDifficulty =
            weakDifficulty.difficulty;

        recommendationReason =
            `${weakDifficulty.difficulty} questions are a useful practice target because recorded outcomes show room for improvement.`;
    } else {
        // When evidence is sufficient and performance is
        // reasonably strong, gradually increase challenge.
        const hard = byDifficulty.Hard;
        const medium = byDifficulty.Medium;
        const easy = byDifficulty.Easy;

        if (
            medium.reviewedProblemCount >= 3 &&
            medium.averageMasteryScore >= 75
        ) {
            recommendedPracticeDifficulty = "Hard";

            recommendationReason =
                "Recorded Medium-question outcomes are encouraging. Try Hard questions to test whether the learning transfers to greater difficulty.";
        } else if (
            easy.reviewedProblemCount >= 3 &&
            easy.averageMasteryScore >= 75 &&
            medium.reviewedProblemCount < 3
        ) {
            recommendedPracticeDifficulty = "Medium";

            recommendationReason =
                "Recorded Easy-question outcomes are encouraging. Medium questions can help establish whether the user is ready for a greater challenge.";
        } else if (
            hard.reviewedProblemCount >= 3 &&
            hard.averageMasteryScore >= 75
        ) {
            recommendedPracticeDifficulty = "Hard";

            recommendationReason =
                "Recorded Hard-question outcomes are encouraging. Continue practising Hard questions while maintaining revision consistency.";
        } else if (
            medium.reviewedProblemCount >= 3
        ) {
            recommendedPracticeDifficulty = "Medium";

            recommendationReason =
                "There is enough Medium-question history to continue building performance at this difficulty.";
        }
    }

    return {
        byDifficulty,
        recommendedPracticeDifficulty,
        recommendationReason,
        limitations: [
            "Difficulty performance is based on saved problems and recorded revisions, not all questions attempted on LeetCode.",
            "Revision quality does not measure solving speed, hint usage, solution exposure, or independent problem-solving ability.",
            "A recommendation is a practice heuristic, not a calibrated prediction of interview performance.",
        ],
    };
}