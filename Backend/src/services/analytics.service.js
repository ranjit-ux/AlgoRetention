
import mongoose from "mongoose";

import Problem from "../models/Problem.js";
import RevisionRecord from "../models/RevisionRecord.js";
import DailyPlan from "../models/DailyPlan.js";
import User from "../models/User.js";
import QuestionCatalog from "../models/QuestionCatalog.js";
import CompanyQuestionMapping from "../models/CompanyQuestionMapping.js";
import BrainInteraction from "../models/BrainInteraction.js";

export class AnalyticsServiceError extends Error {
    constructor(message, statusCode = 400) {
        super(message);
        this.name = "AnalyticsServiceError";
        this.statusCode = statusCode;
    }
}

const DAY_MS = 24 * 60 * 60 * 1000;
const RECENT_WINDOW_DAYS = 90;

const DIFFICULTIES = ["Easy", "Medium", "Hard"];
const STATUSES = ["Solved", "Needs Revision", "Forgotten"];

const successfulQuality = (quality) => [3, 4, 5].includes(quality);
const forgottenQuality = (quality) => quality === 0;

const normalize = (value) =>
    String(value ?? "").trim().toLowerCase();

const unique = (values) => [...new Set(values)];

const parseDate = (value, fieldName) => {
    if (value === undefined || value === null || value === "") {
        return null;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        throw new AnalyticsServiceError(
            `Invalid ${fieldName}. Provide a valid date.`
        );
    }

    return date;
};

const validateTimezone = (timezone) => {
    if (typeof timezone !== "string" || !timezone.trim()) {
        throw new AnalyticsServiceError("Invalid timezone.");
    }

    try {
        new Intl.DateTimeFormat("en-US", { timeZone: timezone });
    } catch {
        throw new AnalyticsServiceError("Invalid timezone.");
    }
};

const validateNow = (now) => {
    if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
        throw new AnalyticsServiceError("Invalid reference date.");
    }
};

const buildDateMatch = (startDate, endDate, field) => {
    if (!startDate && !endDate) {
        return {};
    }

    const range = {};

    if (startDate) range.$gte = startDate;
    if (endDate) range.$lt = endDate;

    return { [field]: range };
};

const getDateKey = (date, timezone = "UTC") =>
    new Intl.DateTimeFormat("en-CA", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(date);

const getMonthKey = (date, timezone = "UTC") =>
    new Intl.DateTimeFormat("en-CA", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
    }).format(date);

const getEmptyReviewSummary = () => ({
    total: 0,
    successful: 0,
    forgotten: 0,
    uniqueQuestions: 0,
});

const getEmptyTopicReviewSummary = () => ({
    totalReviews: 0,
    successfulReviews: 0,
    forgottenReviews: 0,
    reviewedQuestions: 0,
});

const createDifficultyCounter = () => ({
    Easy: 0,
    Medium: 0,
    Hard: 0,
    Unknown: 0,
});

const createStatusCounter = () => ({
    Solved: 0,
    "Needs Revision": 0,
    Forgotten: 0,
});

const addToMap = (map, key, amount = 1) => {
    map.set(key, (map.get(key) ?? 0) + amount);
};

const makeReviewSummary = (reviews) => {
    const problemIds = new Set();

    const summary = getEmptyReviewSummary();

    for (const review of reviews) {
        summary.total += 1;

        if (successfulQuality(review.quality)) {
            summary.successful += 1;
        }

        if (forgottenQuality(review.quality)) {
            summary.forgotten += 1;
        }

        problemIds.add(String(review.problem));
    }

    summary.uniqueQuestions = problemIds.size;

    return summary;
};

const makeActivity = (reviews, problems, timezone) => {
    const byDate = new Map();

    for (const review of reviews) {
        const date = getDateKey(review.revisionDate, timezone);

        const entry = byDate.get(date) ?? {
            date,
            additions: 0,
            reviews: 0,
            successfulReviews: 0,
            forgottenReviews: 0,
        };

        entry.reviews += 1;

        if (successfulQuality(review.quality)) {
            entry.successfulReviews += 1;
        }

        if (forgottenQuality(review.quality)) {
            entry.forgottenReviews += 1;
        }

        byDate.set(date, entry);
    }

    for (const problem of problems) {
        const date = getDateKey(problem.createdAt, timezone);

        const entry = byDate.get(date) ?? {
            date,
            additions: 0,
            reviews: 0,
            successfulReviews: 0,
            forgottenReviews: 0,
        };

        entry.additions += 1;
        byDate.set(date, entry);
    }

    return [...byDate.values()].sort((a, b) =>
        a.date.localeCompare(b.date)
    );
};

const getReviewAttribution = (reviews, problems, field) => {
    const problemMap = new Map(
        problems.map((problem) => [String(problem._id), problem])
    );

    const result = new Map();

    for (const review of reviews) {
        const problem = problemMap.get(String(review.problem));

        const key = problem
            ? String(problem[field] ?? "Unknown")
            : "__unmatched_problem_history__";

        const entry = result.get(key) ?? {
            totalReviews: 0,
            successfulReviews: 0,
            forgottenReviews: 0,
            reviewedProblemIds: new Set(),
        };

        entry.totalReviews += 1;

        if (successfulQuality(review.quality)) {
            entry.successfulReviews += 1;
        }

        if (forgottenQuality(review.quality)) {
            entry.forgottenReviews += 1;
        }

        entry.reviewedProblemIds.add(String(review.problem));

        result.set(key, entry);
    }

    for (const entry of result.values()) {
        entry.reviewedQuestions = entry.reviewedProblemIds.size;
        delete entry.reviewedProblemIds;
    }

    return result;
};


const getCatalogTopics = (problem, catalogByNumber) => {
    const question = catalogByNumber.get(Number(problem.problemNumber));

    if (!question || !Array.isArray(question.topicTags)) {
        return [];
    }

    // Keep one occurrence of each official tag per question.
    const uniqueTopics = new Map();

    for (const tag of question.topicTags) {
        const name = String(tag?.name ?? "").trim();

        if (!name) continue;

        const key = normalize(name);

        if (!uniqueTopics.has(key)) {
            uniqueTopics.set(key, name);
        }
    }

    return [...uniqueTopics.values()];
};

const createCatalogTopicMap = (catalog) =>
    new Map(
        catalog.map((question) => [
            Number(question.problemNumber),
            question,
        ])
    );

const getTopicReviewAttribution = (
    reviews,
    problems,
    catalogByNumber
) => {
    const problemMap = new Map(
        problems.map((problem) => [
            String(problem._id),
            problem,
        ])
    );

    const result = new Map();

    for (const review of reviews) {
        const problem = problemMap.get(String(review.problem));

        const topics = problem
            ? getCatalogTopics(problem, catalogByNumber)
            : [];

        // Reviews without a matching catalog topic remain visible
        // as unattributed history rather than using user-entered topics.
        const attributionTopics = topics.length
            ? topics
            : ["__unmapped_catalog_topic__"];

        for (const topic of attributionTopics) {
            const entry = result.get(topic) ?? {
                totalReviews: 0,
                successfulReviews: 0,
                forgottenReviews: 0,
                reviewedProblemIds: new Set(),
            };

            entry.totalReviews += 1;

            if (successfulQuality(review.quality)) {
                entry.successfulReviews += 1;
            }

            if (forgottenQuality(review.quality)) {
                entry.forgottenReviews += 1;
            }

            entry.reviewedProblemIds.add(String(review.problem));

            result.set(topic, entry);
        }
    }

    for (const entry of result.values()) {
        entry.reviewedQuestions = entry.reviewedProblemIds.size;
        delete entry.reviewedProblemIds;
    }

    return result;
};



const summarizeInventory = (problems, now, catalogByNumber) => {
    const status = createStatusCounter();
    const difficulty = createDifficultyCounter();
    const topics = new Map();

    let dueNow = 0;

    for (const problem of problems) {
        if (Object.hasOwn(status, problem.status)) {
            status[problem.status] += 1;
        }

        const level = Object.hasOwn(difficulty, problem.difficulty)
            ? problem.difficulty
            : "Unknown";

        difficulty[level] += 1;

        const problemTopics = getCatalogTopics(
            problem,
            catalogByNumber
        );

        for (const topic of problemTopics) {
            const topicData = topics.get(topic) ?? {
                topic,
                questions: 0,
                recordedStatus: createStatusCounter(),
                difficulty: createDifficultyCounter(),
                dueNow: 0,
            };

            topicData.questions += 1;

            if (Object.hasOwn(topicData.recordedStatus, problem.status)) {
                topicData.recordedStatus[problem.status] += 1;
            }

            topicData.difficulty[level] += 1;

            if (
                problem.nextRevisionDate &&
                new Date(problem.nextRevisionDate) <= now
            ) {
                topicData.dueNow += 1;
            }

            topics.set(topic, topicData);
        }

        if (
            problem.nextRevisionDate &&
            new Date(problem.nextRevisionDate) <= now
        ) {
            dueNow += 1;
        }
    }

    return {
        total: problems.length,
        recordedStatus: {
            solved: status.Solved,
            needsRevision: status["Needs Revision"],
            forgotten: status.Forgotten,
        },
        difficulty,
        dueNow,
        topics: [...topics.values()].sort(
            (a, b) => b.questions - a.questions
        ),
    };
};


const calculateDifficultyIntelligence = (
    problems,
    reviews,
    now
) => {
    const reviewMap = getReviewAttribution(
        reviews,
        problems,
        "difficulty"
    );

    const inventory = new Map();

    for (const problem of problems) {
        const key = problem.difficulty || "Unknown";

        const entry = inventory.get(key) ?? {
            questions: 0,
            recordedStatus: createStatusCounter(),
            dueNow: 0,
        };

        entry.questions += 1;

        if (Object.hasOwn(entry.recordedStatus, problem.status)) {
            entry.recordedStatus[problem.status] += 1;
        }

        if (
            problem.nextRevisionDate &&
            new Date(problem.nextRevisionDate) <= now
        ) {
            entry.dueNow += 1;
        }

        inventory.set(key, entry);
    }

    const difficulties = [
        ...DIFFICULTIES,
        ...(
            inventory.has("Unknown")
                ? ["Unknown"]
                : []
        ),
    ];

    return {
        classificationBasis: "current_problem_difficulty",

        difficulties: difficulties.map((difficulty) => {
            const item = inventory.get(difficulty) ?? {
                questions: 0,
                recordedStatus: createStatusCounter(),
                dueNow: 0,
            };

            const review = reviewMap.get(difficulty);
            const reviewedQuestions = review?.reviewedQuestions ?? 0;

            return {
                difficulty,
                questions: item.questions,
                recordedStatus: {
                    solved: item.recordedStatus.Solved,
                    needsRevision:
                        item.recordedStatus["Needs Revision"],
                    forgotten: item.recordedStatus.Forgotten,
                },
                dueNow: item.dueNow,
                reviews: {
                    total: review?.totalReviews ?? 0,
                    successful: review?.successfulReviews ?? 0,
                    forgotten: review?.forgottenReviews ?? 0,
                    reviewedQuestions,
                    unreviewedQuestions: Math.max(
                        0,
                        item.questions - reviewedQuestions
                    ),
                },
                evidence: reviewedQuestions > 0
                    ? "review_history_available"
                    : "no_review_history",
            };
        }),

        unmatchedProblemHistory:
            reviewMap.get("__unmatched_problem_history__") ?? {
                ...getEmptyTopicReviewSummary(),
            },
    };
};


const calculateTopicIntelligence = (
    problems,
    reviews,
    now,
    catalogByNumber
) => {
    const reviewMap = getTopicReviewAttribution(
        reviews,
        problems,
        catalogByNumber
    );

    const inventory = summarizeInventory(
        problems,
        now,
        catalogByNumber
    );

    return {
        classificationBasis: "question_catalog_topic_tags",

        topics: inventory.topics.map((item) => {
            const review = reviewMap.get(item.topic);
            const reviewedQuestions = review?.reviewedQuestions ?? 0;

            return {
                topic: item.topic,
                questions: item.questions,
                recordedStatus: {
                    solved: item.recordedStatus.Solved,
                    needsRevision:
                        item.recordedStatus["Needs Revision"],
                    forgotten: item.recordedStatus.Forgotten,
                },
                difficulty: {
                    Easy: item.difficulty.Easy,
                    Medium: item.difficulty.Medium,
                    Hard: item.difficulty.Hard,
                    Unknown: item.difficulty.Unknown,
                },
                dueNow: item.dueNow,
                reviews: {
                    total: review?.totalReviews ?? 0,
                    successful: review?.successfulReviews ?? 0,
                    forgotten: review?.forgottenReviews ?? 0,
                    reviewedQuestions,
                    unreviewedQuestions: Math.max(
                        0,
                        item.questions - reviewedQuestions
                    ),
                },
                evidence: reviewedQuestions > 0
                    ? "review_history_available"
                    : "no_review_history",
            };
        }),

        unmatchedProblemHistory:
            reviewMap.get("__unmapped_catalog_topic__") ?? {
                ...getEmptyTopicReviewSummary(),
            },
    };
};


const calculateRevisionIntelligence = (
    problems,
    reviews,
    plans,
    now,
    timezone,
    catalogByNumber
) => {
        const dueBuckets = {
            overdue1To7Days: 0,
            overdue8To30Days: 0,
            overdueOver30Days: 0,
            dueToday: 0,
            dueNext7Days: 0,
            dueNext30Days: 0,
            scheduledBeyond30Days: 0,
            unscheduled: 0,
        };

        const overdueQuestions = [];
        const upcomingQuestions = [];

        // Convert timezone-local calendar dates into comparable day numbers.
        // This avoids errors caused by time-of-day and daylight-saving changes.
        const getCalendarDayNumber = (dateKey) => {
            const [year, month, day] = dateKey.split("-").map(Number);
            return Date.UTC(year, month - 1, day) / DAY_MS;
        };

        const todayKey = getDateKey(now, timezone);
        const todayNumber = getCalendarDayNumber(todayKey);

        for (const problem of problems) {
            const nextDate = problem.nextRevisionDate
                ? new Date(problem.nextRevisionDate)
                : null;

            if (!nextDate || Number.isNaN(nextDate.getTime())) {
                dueBuckets.unscheduled += 1;
                continue;
            }

            const dueDateKey = getDateKey(nextDate, timezone);
            const dueDayNumber = getCalendarDayNumber(dueDateKey);

            const calendarDayDelta = dueDayNumber - todayNumber;

            if (calendarDayDelta < 0) {
                const daysOverdue = Math.abs(calendarDayDelta);

                if (daysOverdue <= 7) {
                    dueBuckets.overdue1To7Days += 1;
                } else if (daysOverdue <= 30) {
                    dueBuckets.overdue8To30Days += 1;
                } else {
                    dueBuckets.overdueOver30Days += 1;
                }

                overdueQuestions.push({
                    problemNumber: problem.problemNumber,
                    title: problem.title,
                    topics: getCatalogTopics(problem, catalogByNumber),
                    topic: getCatalogTopics(problem, catalogByNumber).join(", ") || "Unmapped",
                    difficulty: problem.difficulty,
                    nextRevisionDate: nextDate,
                    daysOverdue,
                });

                continue;
            }

            if (calendarDayDelta === 0) {
                dueBuckets.dueToday += 1;
            } else if (calendarDayDelta <= 7) {
                dueBuckets.dueNext7Days += 1;
            } else if (calendarDayDelta <= 30) {
                dueBuckets.dueNext30Days += 1;
            } else {
                dueBuckets.scheduledBeyond30Days += 1;
            }

            if (calendarDayDelta <= 30) {
                const officialTopics = getCatalogTopics(
                    problem,
                    catalogByNumber
                );

                upcomingQuestions.push({
                    problemNumber: problem.problemNumber,
                    title: problem.title,
                    topics: officialTopics,
                    topic: officialTopics.join(", ") || "Unmapped",
                    difficulty: problem.difficulty,
                    nextRevisionDate: nextDate,
                });
            }
        }

    overdueQuestions.sort(
        (a, b) => b.daysOverdue - a.daysOverdue
    );

    upcomingQuestions.sort(
        (a, b) => a.nextRevisionDate - b.nextRevisionDate
    );

    const validIntervals = problems
        .map((problem) => Number(problem.interval))
        .filter((interval) =>
            Number.isFinite(interval) && interval >= 0
        );

    const averageInterval = validIntervals.length
        ? validIntervals.reduce((sum, value) => sum + value, 0) /
            validIntervals.length
        : null;

    const reviewIntervals = reviews
        .map((review) => Number(review.intervalAfter))
        .filter((interval) =>
            Number.isFinite(interval) && interval >= 0
        );

    const averageRecordedInterval = reviewIntervals.length
        ? reviewIntervals.reduce((sum, value) => sum + value, 0) /
            reviewIntervals.length
        : null;

    const scheduledTasks = plans.flatMap((plan) =>
        (plan.tasks ?? []).map((task) => ({
            planDate: plan.planDate,
            type: task.type,
            status: task.status,
            problemNumber: task.problemNumber,
            difficulty: task.difficulty,
            topics: getCatalogTopics({ problemNumber: task.problemNumber },catalogByNumber),
            topic: getCatalogTopics(
                { problemNumber: task.problemNumber },
                catalogByNumber
            ).join(", ") || "Unmapped",
        }))
    );

    const scheduledRevisionTasks = scheduledTasks.filter(
        (task) => task.type === "revision"
    );

    const completedScheduledRevisionTasks =
        scheduledRevisionTasks.filter(
            (task) => task.status === "completed"
        );

    const pendingScheduledRevisionTasks =
        scheduledRevisionTasks.filter(
            (task) => task.status === "pending"
        );

    const scheduledNewTasks = scheduledTasks.filter(
        (task) => task.type === "new"
    );

    return {
        dueBuckets,

        totals: {
            overdue: overdueQuestions.length,
            upcomingWithin30Days: upcomingQuestions.length,
            unscheduled: dueBuckets.unscheduled,
        },

        overdueQuestions: overdueQuestions.slice(0, 50),
        upcomingQuestions: upcomingQuestions.slice(0, 50),

        intervals: {
            averageCurrentProblemIntervalDays: averageInterval,
            averageRecordedPostReviewIntervalDays:
                averageRecordedInterval,
            currentIntervalSampleSize: validIntervals.length,
            recordedIntervalSampleSize: reviewIntervals.length,
        },

        scheduledWorkload: {
            plans: plans.length,
            totalTasks: scheduledTasks.length,
            revisionTasks: scheduledRevisionTasks.length,
            completedRevisionTasks:
                completedScheduledRevisionTasks.length,
            pendingRevisionTasks:
                pendingScheduledRevisionTasks.length,
            newTasks: scheduledNewTasks.length,
            completedNewTasks: scheduledNewTasks.filter(
                (task) => task.status === "completed"
            ).length,
            pendingNewTasks: scheduledNewTasks.filter(
                (task) => task.status === "pending"
            ).length,
        },

        actualRevisionEvents: reviews.length,

        reconciliation: {
            exactSameDayComparisonAvailable: false,
            reason:
                "DailyPlan.planDate is a local calendar date, but the User model does not store a timezone. Actual revision events use timestamps. Exact scheduled-versus-actual same-day reconciliation would require a reliable timezone.",
        },
    };
};

const calculateLearningPatterns = (
    problems,
    reviews,
    now,
    timezone,
    catalogByNumber
) => {
    const since = new Date(
        now.getTime() - RECENT_WINDOW_DAYS * DAY_MS
    );

    const recentReviews = reviews.filter(
        (review) =>
            review.revisionDate &&
            new Date(review.revisionDate) >= since &&
            new Date(review.revisionDate) <= now
    );

    const recentAdditions = problems.filter(
        (problem) =>
            problem.createdAt &&
            new Date(problem.createdAt) >= since &&
            new Date(problem.createdAt) <= now
    );

    const activityDates = new Set();

    for (const review of recentReviews) {
        activityDates.add(
            getDateKey(new Date(review.revisionDate), timezone)
        );
    }

    for (const problem of recentAdditions) {
        activityDates.add(
            getDateKey(new Date(problem.createdAt), timezone)
        );
    }

    const orderedDates = [...activityDates].sort();

    const lastReviewDate = reviews.reduce((latest, review) => {
        const date = review.revisionDate
            ? new Date(review.revisionDate)
            : null;

        if (!date || date > now) return latest;

        return !latest || date > latest ? date : latest;
    }, null);

    const lastAdditionDate = problems.reduce((latest, problem) => {
        const date = problem.createdAt
            ? new Date(problem.createdAt)
            : null;

        if (!date || date > now) return latest;

        return !latest || date > latest ? date : latest;
    }, null);

    const lastActivityDate = [lastReviewDate, lastAdditionDate]
        .filter(Boolean)
        .sort((a, b) => b - a)[0] ?? null;

    const inactivityDays = lastActivityDate
        ? Math.max(
            0,
            Math.floor(
                (now.getTime() - lastActivityDate.getTime()) / DAY_MS
            )
        )
        : null;

    const gaps = [];

    for (let index = 1; index < orderedDates.length; index += 1) {
        const getCalendarDayNumber = (dateKey) => {
            const [year, month, day] = dateKey.split("-").map(Number);

            return Date.UTC(year, month - 1, day) / DAY_MS;
        };

        const previous = getCalendarDayNumber(
            orderedDates[index - 1]
        );

        const current = getCalendarDayNumber(
            orderedDates[index]
        );

        const gap = current - previous;

        if (gap > 1) {
            gaps.push({
                from: orderedDates[index - 1],
                to: orderedDates[index],
                inactiveDays: gap - 1,
            });
        }
    }

    const dailyReviewCounts = new Map();

    for (const review of recentReviews) {
        const key = getDateKey(
            new Date(review.revisionDate),
            timezone
        );

        addToMap(dailyReviewCounts, key);
    }

    const reviewDays = [...dailyReviewCounts.keys()].sort();

    const reviewConcentration = [...dailyReviewCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([date, reviews]) => ({ date, reviews }));


    const topicActivity = new Map();

    for (const problem of problems) {
        const problemTopics = getCatalogTopics(
            problem,
            catalogByNumber
        );

        for (const topic of problemTopics) {
            const entry = topicActivity.get(topic) ?? {
                topic,
                questions: 0,
                lastReviewedAt: null,
                recentReviews: 0,
                dueNow: 0,
            };

            entry.questions += 1;

            if (
                problem.nextRevisionDate &&
                new Date(problem.nextRevisionDate) <= now
            ) {
                entry.dueNow += 1;
            }

            topicActivity.set(topic, entry);
        }
    }

    const problemMap = new Map(
        problems.map((problem) => [
            String(problem._id),
            problem,
        ])
    );

    for (const review of reviews) {
        const problem = problemMap.get(String(review.problem));

        if (!problem) continue;

        const problemTopics = getCatalogTopics(
            problem,
            catalogByNumber
        );

        const date = new Date(review.revisionDate);

        for (const topic of problemTopics) {
            const entry = topicActivity.get(topic);

            if (!entry) continue;

            if (date >= since && date <= now) {
                entry.recentReviews += 1;
            }

            if (
                !entry.lastReviewedAt ||
                date > entry.lastReviewedAt
            ) {
                entry.lastReviewedAt = date;
            }
        }
    }


    const neglectedTopics = [...topicActivity.values()]
        .filter((item) =>
            item.questions > 0 &&
            (
                item.recentReviews === 0 ||
                item.dueNow > 0
            )
        )
        .sort((a, b) => {
            if (b.dueNow !== a.dueNow) {
                return b.dueNow - a.dueNow;
            }

            return a.recentReviews - b.recentReviews;
        })
        .slice(0, 20);

    const totalRecentReviews = recentReviews.length;

    const recentReviewCountsByDifficulty = createDifficultyCounter();

    for (const review of recentReviews) {
        const problem = problemMap.get(String(review.problem));
        if (!problem) continue;

        const level = DIFFICULTIES.includes(problem.difficulty)
            ? problem.difficulty
            : "Unknown";

        recentReviewCountsByDifficulty[level] += 1;
    }

    const topDifficulty = Object.entries(
        recentReviewCountsByDifficulty
    )
        .sort((a, b) => b[1] - a[1])[0] ?? null;

    return {
        windowDays: RECENT_WINDOW_DAYS,

        consistency: {
            activeDays: orderedDates.length,
            reviewActiveDays: reviewDays.length,
            daysInWindow: RECENT_WINDOW_DAYS,
            activeDayPercentage: Number(
                (
                    (orderedDates.length / RECENT_WINDOW_DAYS) * 100
                ).toFixed(2)
            ),
            activityDates: orderedDates,
        },

        inactivity: {
            lastActivityAt: lastActivityDate,
            lastReviewAt: lastReviewDate,
            lastAdditionAt: lastAdditionDate,
            daysSinceLastActivity: inactivityDays,
            status: inactivityDays === null
                ? "no_recorded_activity"
                : inactivityDays >= 30
                    ? "inactive_30_days_or_more"
                    : inactivityDays >= 14
                        ? "inactive_14_to_29_days"
                        : inactivityDays >= 7
                            ? "inactive_7_to_13_days"
                            : "recent_activity",
        },

        reviewGaps: {
            gapCount: gaps.length,
            longestObservedGapDays: gaps.length
                ? Math.max(...gaps.map((gap) => gap.inactiveDays))
                : 0,
            gaps: gaps.slice(-20),
        },

        concentration: {
            totalRecentReviews,
            dailyReviewCounts: reviewConcentration,
            reviewCountsByDifficulty:
                recentReviewCountsByDifficulty,
            mostPracticedDifficulty: topDifficulty
                ? {
                    difficulty: topDifficulty[0],
                    reviews: topDifficulty[1],
                }
                : null,
        },

        neglectedTopics,

        limitations: [
            "Activity is based on saved Problem creation timestamps and persisted RevisionRecord events.",
            "Time spent solving questions is not recorded and cannot be inferred.",
            "A saved question is not proof of an independently completed solve.",
            "Topic attribution uses QuestionCatalog.topicTags matched by problemNumber. Questions without catalog topic metadata are excluded from topic-level analytics.",        ],
    };
};

const calculateHistoricalTrends = (
    problems,
    reviews,
    now,
    timezone
) => {
    const daily = new Map();
    const weekly = new Map();
    const monthly = new Map();

    const ensure = (map, key) => {
        if (!map.has(key)) {
            map.set(key, {
                period: key,
                additions: 0,
                reviews: 0,
                successfulReviews: 0,
                forgottenReviews: 0,
            });
        }

        return map.get(key);
    };

    const weekKey = (date) => {
        const [year, month, day] = getDateKey(date, timezone)
            .split("-")
            .map(Number);

        const copy = new Date(Date.UTC(year, month - 1, day));

        const weekday = copy.getUTCDay() || 7;
        copy.setUTCDate(copy.getUTCDate() - weekday + 1);

        return copy.toISOString().slice(0, 10);
    };

    const add = (date, type, review = null) => {
        const dailyKey = getDateKey(date, timezone);
        const weeklyKey = weekKey(date);
        const monthlyKey = getMonthKey(date, timezone);

        for (const [map, key] of [
            [daily, dailyKey],
            [weekly, weeklyKey],
            [monthly, monthlyKey],
        ]) {
            const entry = ensure(map, key);

            if (type === "addition") {
                entry.additions += 1;
            } else {
                entry.reviews += 1;

                if (successfulQuality(review.quality)) {
                    entry.successfulReviews += 1;
                }

                if (forgottenQuality(review.quality)) {
                    entry.forgottenReviews += 1;
                }
            }
        }
    };

    for (const problem of problems) {
        if (problem.createdAt && new Date(problem.createdAt) <= now) {
            add(new Date(problem.createdAt), "addition");
        }
    }

    for (const review of reviews) {
        if (review.revisionDate && new Date(review.revisionDate) <= now) {
            add(new Date(review.revisionDate), "review", review);
        }
    }

    const sortEntries = (map) =>
        [...map.values()].sort((a, b) =>
            a.period.localeCompare(b.period)
        );

    const weeklyEntries = sortEntries(weekly);
    const monthlyEntries = sortEntries(monthly);

    const compareLastTwo = (entries) => {
        if (entries.length < 2) {
            return {
                available: false,
                reason: "Insufficient historical periods for comparison.",
            };
        }

        const current = entries[entries.length - 1];
        const previous = entries[entries.length - 2];

        const metrics = [
            "additions",
            "reviews",
            "successfulReviews",
            "forgottenReviews",
        ];

        const changes = {};

        for (const metric of metrics) {
            const before = previous[metric];
            const after = current[metric];

            changes[metric] = {
                previous: before,
                current: after,
                absoluteChange: after - before,
                percentageChange: before === 0
                    ? null
                    : Number(
                        (((after - before) / before) * 100).toFixed(2)
                    ),
            };
        }

        return {
            available: true,
            previousPeriod: previous.period,
            currentPeriod: current.period,
            changes,
        };
    };

    return {
        daily: sortEntries(daily),
        weekly: weeklyEntries,
        monthly: monthlyEntries,

        comparisons: {
            weekly: compareLastTwo(weeklyEntries),
            monthly: compareLastTwo(monthlyEntries),
        },
    };
};

const calculateCompanyPreparation = (
    problems,
    targetCompanies,
    mappings,
    catalog
) => {
    const normalizedTargets = [
        ...new Map(
            targetCompanies
                .filter(
                    (company) =>
                        typeof company === "string" &&
                        company.trim()
                )
                .map((company) => [
                    normalize(company),
                    company.trim(),
                ])
        ).values(),
    ];

    const savedByNumber = new Map(
        problems.map((problem) => [
            Number(problem.problemNumber),
            problem,
        ])
    );

    const catalogByNumber = new Map(
        catalog.map((question) => [
            Number(question.problemNumber),
            question,
        ])
    );

    const results = [];

    for (const company of normalizedTargets) {
        const companyMappings = mappings.filter((mapping) =>
            (mapping.companies ?? []).some(
                (item) => normalize(item.company) === normalize(company)
            )
        );

        const questionNumbers = unique(
            companyMappings
                .map((mapping) => Number(mapping.problemNumber))
                .filter(Number.isFinite)
        );

        const coverage = {
            totalCatalogQuestions: questionNumbers.length,
            savedQuestions: 0,
            notSavedQuestions: 0,
            catalogMetadataAvailable: 0,
            catalogMetadataMissing: 0,
        };

        const byDifficulty = createDifficultyCounter();
        const byTopic = new Map();

        const savedQuestions = [];
        const uncoveredQuestions = [];

        for (const problemNumber of questionNumbers) {
            const saved = savedByNumber.get(problemNumber);
            const catalogQuestion = catalogByNumber.get(problemNumber);

            const mapping = companyMappings.find(
                (item) =>
                    Number(item.problemNumber) === problemNumber
            );

            const catalogDifficulty = catalogQuestion?.difficulty;
            const catalogTopics = (
                catalogQuestion?.topicTags ?? []
            )
                .map((tag) => tag.name)
                .filter(Boolean);

            if (catalogQuestion) {
                coverage.catalogMetadataAvailable += 1;
            } else {
                coverage.catalogMetadataMissing += 1;
            }

            if (DIFFICULTIES.includes(catalogDifficulty)) {
                byDifficulty[catalogDifficulty] += 1;
            } else {
                byDifficulty.Unknown += 1;
            }

            for (const topic of catalogTopics.length
                ? catalogTopics
                : ["Uncategorized"]) {
                addToMap(byTopic, topic);
            }

            const item = {
                problemNumber,
                title:
                    catalogQuestion?.title ??
                    mapping?.title ??
                    saved?.title ??
                    "Unknown question",
                difficulty: catalogDifficulty ?? null,
                topics: catalogTopics,
                frequency: (
                    mapping?.companies ?? []
                ).find(
                    (entry) =>
                        normalize(entry.company) === normalize(company)
                )?.frequency ?? 0,
            };

            if (saved) {
                coverage.savedQuestions += 1;

                savedQuestions.push({
                    ...item,
                    savedStatus: saved.status,
                    savedDifficulty: saved.difficulty,
                    savedTopic: item.topics.join(", ") || "Unmapped",
                    nextRevisionDate: saved.nextRevisionDate ?? null,
                });
            } else {
                coverage.notSavedQuestions += 1;
                uncoveredQuestions.push(item);
            }
        }

        const coveragePercentage =
            coverage.totalCatalogQuestions === 0
                ? null
                : Number(
                    (
                        (coverage.savedQuestions /
                            coverage.totalCatalogQuestions) * 100
                    ).toFixed(2)
                );

        results.push({
            company,
            coverage: {
                ...coverage,
                percentage: coveragePercentage,
            },
            catalogDifficultyDistribution: byDifficulty,
            catalogTopicDistribution: [...byTopic.entries()]
                .map(([topic, questions]) => ({
                    topic,
                    questions,
                }))
                .sort((a, b) => b.questions - a.questions),
            savedQuestions,
            uncoveredQuestions: uncoveredQuestions.slice(0, 100),
        });
    }

    return {
        targetCompanies: normalizedTargets,
        companies: results,
        limitations: [
            "Coverage is measured against the available CompanyQuestionMapping catalog.",
            "A saved question is counted as covered, not necessarily mastered or independently solved.",
            "Catalog difficulty and topic metadata are used for uncovered questions.",
            "Questions missing from QuestionCatalog are retained in coverage counts but have unknown metadata.",
        ],
    };
};


const calculateEngagement = (interactions, now, catalogByNumber) => {
    const createCounter = () => ({
        shown: 0,
        accepted: 0,
        completed: 0,
        dismissed: 0,
    });

    const totals = createCounter();

    const byTopic = {};
    const byDifficulty = {};
    const byCompany = {};

    const eventFields = {
        shown: "shownAt",
        accepted: "acceptedAt",
        completed: "completedAt",
        dismissed: "dismissedAt",
    };

    for (const record of interactions) {
        const catalogQuestion = catalogByNumber.get(Number(record.problemNumber));

        const topics = getCatalogTopics({ problemNumber: record.problemNumber },catalogByNumber);

        const engagementTopics = topics.length ? topics : ["Unmapped"];
        const difficulty = record.difficulty || "Unknown";

        for (const topic of engagementTopics) {
            byTopic[topic] ??= createCounter();
        }

        byDifficulty[difficulty] ??= createCounter();

        for (const company of record.companies ?? []) {
            byCompany[company] ??= createCounter();
        }

        for (const [event, timestampField] of Object.entries(eventFields)) {
            const eventDate = record[timestampField]
                ? new Date(record[timestampField])
                : null;

            if (
                !eventDate ||
                Number.isNaN(eventDate.getTime()) ||
                eventDate > now
            ) {
                continue;
            }

            totals[event] += 1;

            for (const topic of engagementTopics) {
                byTopic[topic][event] += 1;
            }
            byDifficulty[difficulty][event] += 1;

            for (const company of record.companies ?? []) {
                byCompany[company][event] += 1;
            }
        }
    }

    return {
        windowDays: RECENT_WINDOW_DAYS,
        evidenceCount: interactions.length,
        totals,
        byTopic,
        byDifficulty,
        byCompany,
        limitations: [
            "Interactions describe recorded responses to recommendations, not ability or mastery.",
            "A recommendation that was merely shown is not treated as rejected.",
            "Event counts are based on persisted event timestamps, not only the latest recommendation status.",
            "A recommendation completion is not treated as a verified solve or revision.",
        ],
    };
};


const generateInsights = ({
    inventory,
    reviews,
    revisionIntelligence,
    learningPatterns,
    difficultyIntelligence,
    companyPreparation,
}) => {
    const insights = [];

    const addInsight = ({
        id,
        severity,
        title,
        description,
        evidence,
        recommendation,
        affected = [],
    }) => {
        insights.push({
            id,
            severity,
            title,
            description,
            evidence,
            recommendation,
            affected,
        });
    };

    if (revisionIntelligence.totals.overdue > 0) {
        addInsight({
            id: "overdue_revisions",
            severity: "high",
            title: "Revision backlog exists",
            description:
                `${revisionIntelligence.totals.overdue} saved questions are past their next revision date.`,
            evidence: {
                overdue: revisionIntelligence.totals.overdue,
                buckets: revisionIntelligence.dueBuckets,
            },
            recommendation:
                "Prioritize the oldest overdue questions and work through the revision queue.",
            affected:
                revisionIntelligence.overdueQuestions
                    .slice(0, 10)
                    .map((item) => item.problemNumber),
        });
    }

    const neglected = learningPatterns.neglectedTopics
        .filter((topic) => topic.dueNow > 0);

    if (neglected.length > 0) {
        addInsight({
            id: "neglected_topics_with_due_work",
            severity: "medium",
            title: "Some topics have pending revision work",
            description:
                `${neglected.length} topics contain questions that are due for revision.`,
            evidence: {
                topics: neglected.map((item) => ({
                    topic: item.topic,
                    dueNow: item.dueNow,
                    recentReviews: item.recentReviews,
                })),
            },
            recommendation:
                "Include these topics in your next revision sessions.",
            affected: neglected.map((item) => item.topic),
        });
    }

    if (
        learningPatterns.inactivity.daysSinceLastActivity !== null &&
        learningPatterns.inactivity.daysSinceLastActivity >= 7
    ) {
        addInsight({
            id: "recent_inactivity",
            severity: learningPatterns.inactivity.daysSinceLastActivity >= 30
                ? "high"
                : "medium",
            title: "Learning activity has paused",
            description:
                `No recorded additions or revision events have occurred for ${learningPatterns.inactivity.daysSinceLastActivity} days.`,
            evidence: {
                lastActivityAt:
                    learningPatterns.inactivity.lastActivityAt,
                daysSinceLastActivity:
                    learningPatterns.inactivity.daysSinceLastActivity,
            },
            recommendation:
                "Restart with a manageable revision session rather than trying to clear the entire backlog at once.",
        });
    }

    const noHistoryDifficulties =
        difficultyIntelligence.difficulties.filter(
            (item) =>
                item.questions > 0 &&
                item.reviews.total === 0
        );

    if (noHistoryDifficulties.length > 0) {
        addInsight({
            id: "difficulty_without_review_history",
            severity: "low",
            title: "Some difficulty levels lack review evidence",
            description:
                "Some saved questions have no persisted revision events at their current difficulty level.",
            evidence: noHistoryDifficulties.map((item) => ({
                difficulty: item.difficulty,
                questions: item.questions,
            })),
            recommendation:
                "Review a representative set of these questions to build reliable learning history.",
            affected: noHistoryDifficulties.map(
                (item) => item.difficulty
            ),
        });
    }

    for (const company of companyPreparation.companies) {
        if (
            company.coverage.totalCatalogQuestions > 0 &&
            company.coverage.notSavedQuestions > 0
        ) {
            addInsight({
                id: `company_coverage_${normalize(company.company).replace(/\s+/g, "_")}`,
                severity: "low",
                title: `${company.company} question coverage has gaps`,
                description:
                    `${company.coverage.notSavedQuestions} mapped catalog questions are not currently saved in your Laddr inventory.`,
                evidence: {
                    totalCatalogQuestions:
                        company.coverage.totalCatalogQuestions,
                    savedQuestions: company.coverage.savedQuestions,
                    notSavedQuestions: company.coverage.notSavedQuestions,
                    coveragePercentage: company.coverage.percentage,
                },
                recommendation:
                    "Review the uncovered questions and selectively add the ones relevant to your preparation.",
                affected: company.uncoveredQuestions
                    .slice(0, 10)
                    .map((item) => item.problemNumber),
            });
        }
    }

    if (inventory.total === 0) {
        addInsight({
            id: "empty_inventory",
            severity: "low",
            title: "Your question inventory is empty",
            description:
                "There are no saved questions to analyze yet.",
            evidence: { savedQuestions: 0 },
            recommendation:
                "Add a question after solving it so Laddr can begin tracking your revision history.",
        });
    }

    if (reviews.total === 0 && inventory.total > 0) {
        addInsight({
            id: "no_persisted_review_history",
            severity: "low",
            title: "Revision history is not available yet",
            description:
                "Your inventory contains questions, but no persisted revision events were found in the selected period.",
            evidence: {
                savedQuestions: inventory.total,
                recordedReviewEvents: 0,
            },
            recommendation:
                "Record revisions through Laddr's revision workflow so future analytics can use actual recall outcomes.",
        });
    }

    return insights;
};

export const getAnalyticsOverview = async ({
    userId,
    startDate: startDateInput,
    endDate: endDateInput,
    timezone = "UTC",
    now = new Date(),
} = {}) => {
    if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new AnalyticsServiceError("Invalid user ID.");
    }

    validateNow(now);
    validateTimezone(timezone);

    const startDate = parseDate(startDateInput, "startDate");
    const endDate = parseDate(endDateInput, "endDate");

    if (startDate && endDate && startDate >= endDate) {
        throw new AnalyticsServiceError(
            "startDate must be earlier than endDate."
        );
    }

    const userObjectId = new mongoose.Types.ObjectId(userId);

    const reviewMatch = {
        user: userObjectId,
        ...buildDateMatch(
            startDate,
            endDate,
            "revisionDate"
        ),
        revisionDate: {
            ...(startDate ? { $gte: startDate } : {}),
            ...(endDate ? { $lt: endDate } : {}),
            $lte: now,
        },
    };

    const additionMatch = {
        user: userObjectId,
        ...buildDateMatch(
            startDate,
            endDate,
            "createdAt"
        ),
        createdAt: {
            ...(startDate ? { $gte: startDate } : {}),
            ...(endDate ? { $lt: endDate } : {}),
            $lte: now,
        },
    };

    const recentSince = new Date(
        now.getTime() - RECENT_WINDOW_DAYS * DAY_MS
    );

    const [
        user,
        problems,
        allReviews,
        plans,
        mappings,
        catalog,
        interactions,
    ] = await Promise.all([
        User.findById(userObjectId)
            .select("targetCompanies currentStreak bestStreak createdAt")
            .lean(),

        Problem.find({
            user: userObjectId,
            // createdAt: { $lte: now },
        })
            .select(
                [
                    "_id",
                    "title",
                    "problemNumber",
                    "link",
                    "difficulty",
                    "topic",
                    "companies",
                    "status",
                    "revisionCount",
                    "overdueCount",
                    "lastRevisionDate",
                    "nextRevisionDate",
                    "repetition",
                    "interval",
                    "easinessFactor",
                    "successfulRevisions",
                    "failedRevisions",
                    "solvedAt",
                    "createdAt",
                    "updatedAt",
                ].join(" ")
            )
            .lean(),

        RevisionRecord.find({
            user: userObjectId,
        })
            .select(
                [
                    "_id",
                    "problem",
                    "quality",
                    "intervalBefore",
                    "intervalAfter",
                    "repetitionBefore",
                    "repetitionAfter",
                    "revisionDate",
                    "nextRevisionDateAfter",
                    "createdAt",
                ].join(" ")
            )
            .sort({ revisionDate: 1 })
            .lean(),

        DailyPlan.find({
            user: userObjectId,
            planDate: { $lte: getDateKey(now, timezone) },
        })
            .select("planDate tasks generatedAt")
            .sort({ planDate: 1 })
            .lean(),

        CompanyQuestionMapping.find({})
            .select("problemNumber title companies")
            .lean(),

        QuestionCatalog.find({})
            .select(
                "problemNumber title titleSlug link difficulty topicTags isPaidOnly"
            )
            .lean(),

        BrainInteraction.find({
            user: userObjectId,
            shownAt: {
                $gte: recentSince,
                $lte: now,
            },
        })
            .select(
                "status recommendationType problemNumber title topic difficulty companies shownAt acceptedAt completedAt dismissedAt"
            )
            .sort({ shownAt: -1 })
            .lean(),
            ]);

    const catalogByNumber = createCatalogTopicMap(catalog);

    const selectedReviews = allReviews.filter((review) => {
        const date = new Date(review.revisionDate);

        return (
            date <= now &&
            (!startDate || date >= startDate) &&
            (!endDate || date < endDate)
        );
    });

    const selectedProblems = problems.filter((problem) => {
        const date = new Date(problem.createdAt);

        return (
            date <= now &&
            (!startDate || date >= startDate) &&
            (!endDate || date < endDate)
        );
    });

    const inventory = summarizeInventory(problems, now, catalogByNumber);

    const reviews = makeReviewSummary(selectedReviews);

    const activity = makeActivity(
        selectedReviews,
        selectedProblems,
        timezone
    );

    const topicIntelligence = calculateTopicIntelligence(
        problems,
        selectedReviews,
        now,
        catalogByNumber
    );

    const difficultyIntelligence = calculateDifficultyIntelligence(
        problems,
        selectedReviews,
        now
    );

    const revisionIntelligence = calculateRevisionIntelligence(
        problems,
        allReviews,
        plans,
        now,
        timezone,
        catalogByNumber
    );

    const learningPatterns = calculateLearningPatterns(
        problems,
        allReviews,
        now,
        timezone,
        catalogByNumber
    );

    const historicalTrends = calculateHistoricalTrends(
        problems,
        allReviews,
        now,
        timezone
    );

    const targetCompanies = Array.isArray(user?.targetCompanies)
        ? user.targetCompanies
        : [];

    const companyPreparation = calculateCompanyPreparation(
        problems,
        targetCompanies,
        mappings,
        catalog
    );

    const engagement = calculateEngagement(interactions, now, catalogByNumber);

    const insights = generateInsights({
        inventory,
        reviews,
        revisionIntelligence,
        learningPatterns,
        difficultyIntelligence,
        companyPreparation,
    });

    return {
        period: {
            startDate: startDate?.toISOString() ?? null,
            endDate: endDate?.toISOString() ?? null,
            timezone,
        },

        inventory: {
            total: inventory.total,
            recordedStatus: inventory.recordedStatus,
            difficulty: inventory.difficulty,
            topics: inventory.topics.map((item) => ({
                topic: item.topic,
                questions: item.questions,
            })),
            dueNow: inventory.dueNow,
        },

        reviews,

        activity: {
            daysActive: activity.length,
            daily: activity,
        },

        topicIntelligence,

        difficultyIntelligence,

        revisionIntelligence,

        learningPatterns,

        companyPreparation,

        historicalTrends,

        engagement,

        insights,

        cohortBasis: "recommendations_shown_in_last_90_days",

        dataQuality: {
            currentInventoryIsPeriodIndependent: true,
            reviewEventsArePeriodFiltered: true,
            additionsArePeriodFiltered: true,
            futureReviewEventsExcluded: true,
            userScoped: true,

            historicalTopicAndDifficultySnapshotsAvailable: false,
            topicClassificationBasis: "QuestionCatalog.topicTags matched by Problem.problemNumber",

            limitations: [
                "Topic attribution uses current QuestionCatalog.topicTags matched by problemNumber. Historical topic snapshots are not stored. Questions without matching catalog topic metadata are excluded from topic-level analytics.",                "DailyPlan.planDate is a local date string without a stored timezone. Scheduled tasks cannot be reliably reconciled against timestamped revision events on the same local calendar day.",
                "Question solve time and independent solve verification are not recorded.",
                "Company coverage depends on the completeness of CompanyQuestionMapping and QuestionCatalog.",
                "Brain interaction data describes recommendation behavior, not demonstrated learning ability.",
                "Deleted or unmatched Problem references remain in review totals but cannot be attributed to current topics or difficulty.",
            ],
        },
    };
};
