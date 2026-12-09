const MASTERY_THRESHOLD = 60;
const WEAK_TOPIC_THRESHOLD = 60;
const TOPIC_DIFFICULTY_BONUS = 10;

const VALID_EVIDENCE_LEVELS = new Set([
    "no_history",
    "limited",
    "moderate",
    "strong",
]);

const VALID_DIFFICULTIES = new Set([
    "Easy",
    "Medium",
    "Hard",
]);

const REPEATED_DISMISSAL_PENALTY = 15;

/**
 * Attach consistent evidence and confidence metadata to recommendations.
 *
 * Confidence describes the recommendation's supporting evidence.
 * It does not represent the probability of solving a coding problem.
 */
function attachRecommendationMetadata(action) {
    const evidenceLevel =
        typeof action.evidence === "string" &&
        VALID_EVIDENCE_LEVELS.has(action.evidence)
            ? action.evidence
            : "no_history";

    let recommendationEvidence;
    let recommendationConfidence;

    if (
        action.type === "add_first_problem" ||
        action.type === "complete_first_review"
    ) {
        recommendationEvidence = {
            level: "none",
            reason:
                "There is insufficient revision history to estimate mastery.",
        };

        recommendationConfidence = {
            level: "high",
            meaning:
                "The next step is clear, but the candidate's mastery is unknown.",
        };
    } else if (action.type === "revise_problem") {
        recommendationEvidence = {
            level: evidenceLevel,
            reason: action.reason,
        };

        recommendationConfidence = {
            level: "high",
            meaning:
                "The revision is supported by the problem's recorded status or scheduled due date. This confidence describes the recommendation, not the candidate's mastery.",
        };
    } else if (
        action.type === "practice_weak_problem" ||
        action.type === "practice_weak_topic" ||
        action.type === "practice_company_question"
    ) {
        recommendationEvidence = {
            level: evidenceLevel,
            reason:
                evidenceLevel === "strong"
                    ? "Multiple recorded outcomes support this recommendation."
                    : evidenceLevel === "moderate"
                      ? "Some recorded outcomes support this recommendation."
                      : evidenceLevel === "limited"
                        ? "A limited amount of learning history supports this recommendation."
                        : "There is insufficient learning history for a reliable mastery estimate.",
        };

        recommendationConfidence = {
            level:
                evidenceLevel === "strong" ||
                evidenceLevel === "moderate"
                    ? "moderate"
                    : "low",
            meaning:
                "Confidence reflects the available historical evidence, not the probability of solving an interview problem.",
        };
    } else {
        recommendationEvidence = {
            level: "limited",
            reason:
                "This recommendation has limited supporting evidence.",
        };

        recommendationConfidence = {
            level: "low",
            meaning: "This recommendation is a fallback action.",
        };
    }

    return {
        ...action,
        recommendationEvidence,
        recommendationConfidence,
    };
}

/**
 * Validate the minimum structure required by the recommendation engine.
 */
function validateCandidateState(candidateState) {
    if (
        !candidateState ||
        !Array.isArray(candidateState.priorities) ||
        !Array.isArray(candidateState.topics) ||
        !candidateState.summary ||
        typeof candidateState.summary !== "object"
    ) {
        throw new TypeError("A valid candidate state is required.");
    }

    const { totalProblems, reviewedProblems } = candidateState.summary;

    if (
        !Number.isFinite(totalProblems) ||
        totalProblems < 0 ||
        !Number.isFinite(reviewedProblems) ||
        reviewedProblems < 0
    ) {
        throw new TypeError(
            "Candidate state must contain valid totalProblems and reviewedProblems counts."
        );
    }
}

/**
 * Calculate the preferred practice difficulty.
 *
 * Prefer difficulty-specific review evidence when available.
 * Otherwise, fall back to the overall mastery heuristic.
 */
function getPreferredDifficulty(candidateState) {
    const difficultyPerformance = candidateState.difficultyPerformance;

    const recommendedDifficulty =
        difficultyPerformance?.recommendedPracticeDifficulty;

    const hasDifficultyEvidence = Object.values(
        difficultyPerformance?.byDifficulty ?? {}
    ).some(
        (profile) =>
            Number.isFinite(Number(profile?.reviewedProblemCount)) &&
            Number(profile.reviewedProblemCount) > 0
    );

    const hasPersonalizedDifficulty =
        VALID_DIFFICULTIES.has(recommendedDifficulty) &&
        hasDifficultyEvidence;

    const overallMastery = Number(
        candidateState.summary?.overallMasteryScore
    );

    const fallbackDifficulty =
        !Number.isFinite(overallMastery) || overallMastery < 60
            ? "Easy"
            : overallMastery < 80
              ? "Medium"
              : "Hard";

    return {
        difficultyPerformance,
        hasPersonalizedDifficulty,
        preferredDifficulty: hasPersonalizedDifficulty
            ? recommendedDifficulty
            : fallbackDifficulty,
    };
}

/**
 * Return a difficulty-fit score.
 *
 * Exact match: 3
 * Adjacent difficulty: 2
 * Furthest difficulty: 1
 * Unknown difficulty: 0
 */
function getDifficultyFit(preferredDifficulty, difficulty) {
    const scores = {
        Easy: {
            Easy: 3,
            Medium: 2,
            Hard: 1,
        },
        Medium: {
            Easy: 2,
            Medium: 3,
            Hard: 2,
        },
        Hard: {
            Easy: 1,
            Medium: 2,
            Hard: 3,
        },
    };

    if (!VALID_DIFFICULTIES.has(difficulty)) {
        return 0;
    }

    return scores[preferredDifficulty]?.[difficulty] ?? 0;
}

/**
 * Normalize company names for consistent matching.
 */
function normalizeCompanyName(company) {
    return typeof company === "string"
        ? company.trim().toLowerCase()
        : "";
}

/**
 * Normalize topic names for consistent matching.
 */
function normalizeTopicName(topic) {
    return typeof topic === "string"
        ? topic.trim().toLowerCase()
        : "";
}

/**
 * Extract repeated-dismissal signals.
 *
 * These signals affect recommendation ranking only.
 * They are never treated as evidence of poor mastery.
 */
function getRepeatedDismissalCounts(behaviorProfile) {
    if (!Array.isArray(behaviorProfile?.repeatedDismissals)) {
        return new Map();
    }

    const counts = new Map();

    for (const item of behaviorProfile.repeatedDismissals) {
        if (
            !Number.isSafeInteger(item?.problemNumber) ||
            item.problemNumber <= 0 ||
            !Number.isFinite(item.dismissedCount) ||
            item.dismissedCount < 2
        ) {
            continue;
        }

        counts.set(
            item.problemNumber,
            item.dismissedCount
        );
    }

    return counts;
}

/**
 * Return a bounded ranking adjustment for an exact problem.
 *
 * A repeated dismissal reduces recommendation priority.
 * It does not change mastery, evidence, or revision urgency.
 */
function getDismissalAdjustment(problemNumber, dismissalCounts) {
    const dismissedCount = dismissalCounts.get(problemNumber) ?? 0;

    if (dismissedCount < 2) {
        return {
            penalty: 0,
            dismissedCount: 0,
        };
    }

    return {
        penalty: REPEATED_DISMISSAL_PENALTY,
        dismissedCount,
    };
}

/**
 * Rank unsolved questions associated with the user's target companies.
 *
 * Ranking signals:
 * 1. Number of unique target companies associated with the question.
 * 2. Historical company-question frequency.
 * 3. Matches with demonstrated weak topics.
 * 4. Fit with the user's preferred practice difficulty.
 * 5. An additional bonus when the question matches both a weak topic
 *    and the preferred difficulty.
 *
 * This is a deterministic heuristic, not a calibrated prediction.
 */
export function getCompanyQuestionAction(
    candidateState,
    behaviorProfile = null
) {
    const questions = Array.isArray(candidateState.practiceQuestions)
        ? candidateState.practiceQuestions
        : [];

    if (questions.length === 0) {
        return null;
    }

    const dismissalCounts = getRepeatedDismissalCounts(behaviorProfile);

    const targetCompanies = new Set(
        (candidateState.targetCompanies || [])
            .filter((company) => typeof company === "string")
            .map(normalizeCompanyName)
            .filter(Boolean)
    );

    if (targetCompanies.size === 0) {
        return null;
    }

    // Build a lookup of topic mastery from recorded learning history.
    const topicMastery = new Map();

    for (const topic of candidateState.topics || []) {
        const normalizedTopic = normalizeTopicName(topic.topic);

        if (
            normalizedTopic &&
            Number.isFinite(topic.score)
        ) {
            topicMastery.set(normalizedTopic, topic.score);
        }
    }

    const {
        difficultyPerformance,
        hasPersonalizedDifficulty,
        preferredDifficulty,
    } = getPreferredDifficulty(candidateState);

    const rankedQuestions = questions
        .filter((question) => {
            return (
                Number.isSafeInteger(question.problemNumber) &&
                question.problemNumber > 0 &&
                typeof question.title === "string" &&
                question.title.trim().length > 0
            );
        })
        .map((question) => {
            const questionCompanies = Array.isArray(question.companies)
                ? question.companies
                : [];

            const matchingCompanies = questionCompanies.filter((item) => {
                return targetCompanies.has(
                    normalizeCompanyName(item?.company)
                );
            });

            // Count unique matching companies, not mapping records.
            const uniqueCompanyNames = new Set(
                matchingCompanies
                    .map((item) =>
                        normalizeCompanyName(item?.company)
                    )
                    .filter(Boolean)
            );

            // Sum the frequencies of matching company mappings.
            const companyFrequency = matchingCompanies.reduce(
                (total, item) => {
                    const frequency = Number(item?.frequency);

                    return (
                        total +
                        (Number.isFinite(frequency)
                            ? Math.max(0, frequency)
                            : 0)
                    );
                },
                0
            );

            const tags = Array.isArray(question.topicTags)
                ? question.topicTags
                : [];

            const questionTopics = [
                question.topic,
                ...tags.map((tag) =>
                    typeof tag === "string"
                        ? tag
                        : tag?.name
                ),
            ]
                .map(normalizeTopicName)
                .filter(Boolean);

            // Identify unique topics with demonstrated low mastery.
            const uniqueWeakTopics = [
                ...new Set(
                    questionTopics.filter((topic) => {
                        const score = topicMastery.get(topic);

                        return (
                            Number.isFinite(score) &&
                            score < WEAK_TOPIC_THRESHOLD
                        );
                    })
                ),
            ];

            const difficulty = VALID_DIFFICULTIES.has(
                question.difficulty
            )
                ? question.difficulty
                : null;

            const difficultyFit = getDifficultyFit(
                preferredDifficulty,
                difficulty
            );

            const difficultyReason = hasPersonalizedDifficulty
                ? difficultyPerformance?.recommendationReason || null
                : null;

            // Signal 1: company relevance.
            const companyScore =
                uniqueCompanyNames.size * 100;

            // Signal 2: historical company-question frequency.
            const frequencyScore =
                Math.log1p(companyFrequency) * 10;

            // Signal 3: target demonstrated weak topics.
            const weakTopicScore =
                uniqueWeakTopics.length * 15;

            // Signal 4: fit the preferred practice difficulty.
            const difficultyScore =
                difficultyFit * 5;

            // Signal 5: combine topic weakness and difficulty fit.
            //
            // This is a relevance bonus, not evidence that the user
            // struggles with this specific topic at this difficulty.
            const matchesPreferredDifficulty =
                difficulty !== null &&
                difficulty === preferredDifficulty;

            const weakTopicDifficultyBonus =
                uniqueWeakTopics.length > 0 &&
                matchesPreferredDifficulty
                    ? TOPIC_DIFFICULTY_BONUS
                    : 0;

            const relevanceScore =
                companyScore +
                frequencyScore +
                weakTopicScore +
                difficultyScore +
                weakTopicDifficultyBonus;

            const dismissalAdjustment = getDismissalAdjustment(
                question.problemNumber,
                dismissalCounts
            );

            const adjustedRelevanceScore =
                relevanceScore - dismissalAdjustment.penalty;

            return {
                ...question,
                matchingCompanies,
                matchingCompanyCount: uniqueCompanyNames.size,
                companyFrequency,
                weakTopicMatches: uniqueWeakTopics,
                difficultyFit,
                difficultyReason,
                hasPersonalizedDifficulty,
                preferredDifficulty,
                weakTopicDifficultyBonus,
                relevanceScore,
                dismissalPenalty: dismissalAdjustment.penalty,
                dismissedCount: dismissalAdjustment.dismissedCount,
                adjustedRelevanceScore,
            };
        })
        // Only recommend questions associated with target companies.
        .filter((question) => question.matchingCompanyCount > 0)
        .sort(
            (a, b) =>
                b.adjustedRelevanceScore - a.adjustedRelevanceScore ||
                b.relevanceScore - a.relevanceScore ||
                b.matchingCompanyCount - a.matchingCompanyCount ||
                b.companyFrequency - a.companyFrequency ||
                a.problemNumber - b.problemNumber
        );

    const question = rankedQuestions[0];

    if (!question) {
        return null;
    }

    const companyNames = [
        ...new Set(
            question.matchingCompanies
                .map((item) =>
                    typeof item?.company === "string"
                        ? item.company.trim()
                        : ""
                )
                .filter(Boolean)
        ),
    ];

    const weakTopicsText =
        question.weakTopicMatches.length > 0
            ? ` It also targets topic(s) where your recorded mastery is below ${WEAK_TOPIC_THRESHOLD}/100: ${question.weakTopicMatches.join(", ")}.`
            : "";

    const difficultyText = question.difficulty
        ? ` Difficulty: ${question.difficulty}.`
        : "";

    const personalizedDifficultyText =
        question.hasPersonalizedDifficulty &&
        question.difficultyReason
            ? `Difficulty selected using your recorded performance: ${question.difficultyReason}`
            : "";

    const topicDifficultyText =
        question.weakTopicDifficultyBonus > 0
            ? " This question also matches your preferred practice difficulty while targeting a weak topic."
            : "";

    const preferredDifficultyProfile =
        question.hasPersonalizedDifficulty
            ? difficultyPerformance?.byDifficulty?.[
                  question.preferredDifficulty
              ]
            : null;

    const validEvidence = VALID_EVIDENCE_LEVELS.has(
        preferredDifficultyProfile?.evidence
    )
        ? preferredDifficultyProfile.evidence
        : "limited";

    return {
        type: "practice_company_question",
        title: `Practice: ${question.title}`,
        reason:
            "This unsolved question is associated with your target companies: " +
            `${companyNames.join(", ")}.` +
            weakTopicsText +
            difficultyText +
            personalizedDifficultyText +
            topicDifficultyText +
            " Company frequency indicates historical dataset relevance, not a prediction of interview questions.",
        priorityScore: 10,
        evidence: question.hasPersonalizedDifficulty
            ? validEvidence
            : "limited",
        problemId: null,
        problemNumber: question.problemNumber,
        link: question.link || null,
        difficulty: question.difficulty || null,
        topic: question.topic || "Uncategorized",
        topics: [
            ...new Map(
                [
                    question.topic,
                    ...(Array.isArray(question.topicTags)
                        ? question.topicTags.map((tag) =>
                            typeof tag === "string" ? tag : tag?.name
                        )
                        : []),
                ]
                    .map((value) => String(value ?? "").trim())
                    .filter(Boolean)
                    .map((value) => [value.toLowerCase(), value])
            ).values(),
        ],
        companies: companyNames,
        companyFrequency: question.companyFrequency,
        isPaidOnly: Boolean(question.isPaidOnly),
        weakTopicMatches: question.weakTopicMatches,
        difficultyFit: question.difficultyFit,
        preferredDifficulty: question.preferredDifficulty,
        weakTopicDifficultyBonus:question.weakTopicDifficultyBonus,
        relevanceScore: question.relevanceScore,

        // Behavioral adjustment metadata
        dismissalPenalty: question.dismissalPenalty,
        dismissedCount: question.dismissedCount,
        behaviorAdjustment:
            question.dismissalPenalty > 0
                ? {
                      type: "repeated_dismissal",
                      penalty: question.dismissalPenalty,
                      dismissedCount: question.dismissedCount,
                      explanation:
                          "This exact question has been dismissed repeatedly, so its ranking was reduced.",
                  }
                : null,

        scoreMeaning:
            "Ranking uses deterministic company relevance, topic weakness, difficulty fit, and a combined topic-difficulty heuristic. It is not a calibrated prediction.",
    };
}

/**
 * Produce a deterministic next-action recommendation.
 *
 * Priority:
 * 1. Forgotten problems and overdue revisions.
 * 2. Other problems needing revision.
 * 3. Weak individual problems.
 * 4. Weak topics.
 * 5. Establish review history.
 * 6. Practice a relevant target-company question.
 * 7. Solve a new problem as a fallback.
 *
 * Higher-priority revision and weakness actions are intentionally
 * considered before target-company question recommendations.
 */
export function getNextAction(candidateState, behaviorProfile = null) {
    validateCandidateState(candidateState);

    const { priorities, topics, summary } = candidateState;

    const dismissalCounts = getRepeatedDismissalCounts(behaviorProfile);

    if (summary.totalProblems === 0) {
        return attachRecommendationMetadata({
            type: "add_first_problem",
            title: "Add your first coding problem",
            reason:
                "Laddr needs a saved problem to begin building your learning history.",
            priorityScore: 100,
            evidence: "no_history",
            problemId: null,
            topic: null,
            topics: [],
            scoreMeaning:
                "Deterministic ranking heuristic; not a calibrated prediction.",
        });
    }

    const candidates = [];

    // Evaluate individual saved problems.
    for (const problem of priorities) {
        const overdueDays = Math.max(
            0,
            Number(problem.overdueDays) || 0
        );

        const isForgotten = problem.status === "Forgotten";
        const needsRevision = problem.status === "Needs Revision";

        // Revision actions take precedence over weak-area actions.
        if (isForgotten || overdueDays > 0 || needsRevision) {
            const priorityScore =
                (isForgotten ? 100 : 0) +
                Math.min(overdueDays, 60) +
                (needsRevision ? 10 : 0);

            candidates.push({
                type: "revise_problem",
                title: `Revise: ${problem.title}`,
                reason:
                    problem.reason ||
                    "This problem is due for revision.",
                priorityScore,
                evidence: problem.masteryEvidence ?? "no_history",
                problemId: problem.problemId ?? null,
                topic: problem.topic ?? null,
                topics: Array.isArray(problem.topics) ? problem.topics : [],
            });

            continue;
        }

        // Recommend strengthening a problem with low estimated mastery.
        if (
            typeof problem.masteryScore === "number" &&
            Number.isFinite(problem.masteryScore) &&
            problem.masteryScore < MASTERY_THRESHOLD
        ) {
            const dismissalAdjustment = getDismissalAdjustment(
                problem.problemNumber,
                dismissalCounts
            );
            candidates.push({
                type: "practice_weak_problem",
                title: `Strengthen recall: ${problem.title}`,
                reason:
                    `Recorded review outcomes give this problem a ` +
                    `mastery estimate of ${problem.masteryScore}/100. ` +
                    "This is a heuristic, not a calibrated probability.",
                priorityScore:
                    35 + (MASTERY_THRESHOLD - problem.masteryScore)-dismissalAdjustment.penalty,
                evidence: problem.masteryEvidence ?? "no_history",
                problemId: problem.problemId ?? null,
                topic: problem.topic ?? null,
                topics: Array.isArray(problem.topics) ? problem.topics : [],
                problemNumber: problem.problemNumber ?? null,
                dismissalPenalty: dismissalAdjustment.penalty,
                dismissedCount: dismissalAdjustment.dismissedCount,
            });
        }
    }

    // Evaluate weak topics using recorded mastery estimates.
    for (const topic of topics) {
        if (
            typeof topic.score === "number" &&
            Number.isFinite(topic.score) &&
            topic.score < WEAK_TOPIC_THRESHOLD
        ) {
            candidates.push({
                type: "practice_weak_topic",
                title: `Practice ${topic.topic}`,
                reason:
                    `Recorded review outcomes for ${topic.topic} have ` +
                    `an average mastery estimate of ${topic.score}/100.`,
                priorityScore:
                    40 +
                    (WEAK_TOPIC_THRESHOLD - topic.score) +
                    Math.min(
                        Math.max(
                            0,
                            Number(topic.reviewedProblemCount) || 0
                        ) * 2,
                        10
                    ),
                evidence: topic.evidence ?? "no_history",
                problemId: null,
                topic: topic.topic,
                topics: [topic.topic],
            });
        }
    }

    // Select the highest-priority revision or weak-area action.
    candidates.sort(
        (a, b) =>
            b.priorityScore - a.priorityScore ||
            String(a.problemId || "").localeCompare(
                String(b.problemId || "")
            ) ||
            a.title.localeCompare(b.title)
    );

    if (candidates.length > 0) {
        return attachRecommendationMetadata({
            ...candidates[0],
            scoreMeaning:
                "Deterministic ranking heuristic; not a calibrated prediction.",
        });
    }

    // Establish a learning baseline before making recommendations
    // that depend on revision outcomes.
    if (summary.reviewedProblems === 0) {
        return attachRecommendationMetadata({
            type: "complete_first_review",
            title: "Review a solved problem to establish a baseline",
            reason:
                "You have saved problems but no recorded revision outcomes. " +
                "Laddr needs evidence before estimating mastery.",
            priorityScore: 20,
            evidence: "no_history",
            problemId: priorities[0]?.problemId ?? null,
            topic: priorities[0]?.topic ?? null,
            topics: priorities[0]?.topics ?? [],
            scoreMeaning:
                "Deterministic ranking heuristic; not a calibrated prediction.",
        });
    }

    // Recommend a company-relevant question only after higher-priority
    // revision and weak-area actions have been ruled out.
    const companyQuestion = getCompanyQuestionAction(
        candidateState,
        behaviorProfile
    );

    if (companyQuestion) {
        return attachRecommendationMetadata(companyQuestion);
    }

    // Final fallback when no more specific recommendation is available.
    return attachRecommendationMetadata({
        type: "practice_new_problem",
        title: "Solve a new problem",
        reason:
            "No overdue revisions or sufficiently supported weak-area recommendations were found, and no matching company question is available. Practising a new problem can expand your coverage.",
        priorityScore: 10,
        evidence: "limited",
        problemId: null,
        topic: null,
        topics: [],
        scoreMeaning:
            "Deterministic ranking heuristic; not a calibrated prediction.",
    });
}