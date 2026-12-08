
import mongoose from "mongoose";
import BrainInteraction from "../../models/BrainInteraction.js";
import { buildBehaviorProfile } from "../behaviorProfile.js";

const EVENTS = new Set([
    "shown",
    "accepted",
    "completed",
    "dismissed",
]);

const DIFFICULTIES = new Set([
    "Easy",
    "Medium",
    "Hard",
]);

const STATUS_RANK = {
    shown: 0,
    accepted: 1,
    dismissed: 2,
    completed: 3,
};

const BEHAVIOR_WINDOW_DAYS = 90;
const MAX_RECORD_LIMIT = 1000;
const DEFAULT_RECORD_LIMIT = 500;

export class BrainInteractionError extends Error {
    constructor(message, statusCode = 400) {
        super(message);
        this.name = "BrainInteractionError";
        this.statusCode = statusCode;
    }
}

function cleanString(value, maxLength = 160) {
    return typeof value === "string"
        ? value.trim().slice(0, maxLength)
        : "";
}


function normalizeTopics(recommendation) {
    const incomingTopics = Array.isArray(recommendation.topics)
        ? recommendation.topics
        : [];

    const values = [
        ...incomingTopics,
        recommendation.topic,
    ];

    return [
        ...new Map(
            values
                .filter((value) => typeof value === "string")
                .map((value) => value.trim())
                .filter(Boolean)
                .map((value) => [value.toLowerCase(), value])
        ).values(),
    ].slice(0, 30);
}

function normalizePayload(payload = {}) {
    const { event, recommendationId, recommendation } = payload;

    if (!EVENTS.has(event)) {
        throw new BrainInteractionError(
            "event must be shown, accepted, completed, or dismissed."
        );
    }

    if (
        typeof recommendationId !== "string" ||
        !recommendationId.trim() ||
        recommendationId.length > 120
    ) {
        throw new BrainInteractionError(
            "recommendationId is required and must be at most 120 characters."
        );
    }

    if (
        !recommendation ||
        typeof recommendation !== "object" ||
        Array.isArray(recommendation)
    ) {
        throw new BrainInteractionError(
            "recommendation must be an object."
        );
    }

    const difficulty = DIFFICULTIES.has(recommendation.difficulty)
        ? recommendation.difficulty
        : null;

    const companies = Array.isArray(recommendation.companies)
        ? [
              ...new Set(
                  recommendation.companies
                      .filter((item) => typeof item === "string")
                      .map((item) => item.trim())
                      .filter(Boolean)
              ),
          ].slice(0, 20)
        : [];

    const problemNumber =
        Number.isSafeInteger(recommendation.problemNumber) &&
        recommendation.problemNumber > 0
            ? recommendation.problemNumber
            : null;

    const topics = normalizeTopics(recommendation);

    return {
        event,
        recommendationId: recommendationId.trim(),
        recommendationType:
            cleanString(recommendation.type, 80) || "unknown",
        problemNumber,
        title: cleanString(recommendation.title),
        topic: topics[0] || cleanString(recommendation.topic, 100),
        topics,
        difficulty,
        companies,
    };
}


function validateUserAndDate(userId, now) {
    if (!userId || !mongoose.isValidObjectId(userId)) {
        throw new BrainInteractionError(
            "A valid userId is required."
        );
    }

    if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
        throw new BrainInteractionError(
            "now must be a valid Date."
        );
    }
}

function normalizeLimit(limit) {
    if (!Number.isFinite(limit)) {
        return DEFAULT_RECORD_LIMIT;
    }

    return Math.min(
        Math.max(Math.floor(limit), 1),
        MAX_RECORD_LIMIT
    );
}

/**
 * Records a recommendation lifecycle event.
 *
 * A recommendation can move through:
 * shown -> accepted -> completed
 *
 * Dismissal is also recorded as an explicit event.
 * Existing lifecycle timestamps are preserved.
 */

export async function recordBrainInteraction({
    userId,
    payload,
    now = new Date(),
} = {}) {
    validateUserAndDate(userId, now);

    const data = normalizePayload(payload);

    const filter = {
        user: userId,
        recommendationId: data.recommendationId,
    };

    const insertFields = {
        user: userId,
        recommendationId: data.recommendationId,
        recommendationType: data.recommendationType,
        problemNumber: data.problemNumber,
        title: data.title,
        topic: data.topic,
        topics: data.topics,
        difficulty: data.difficulty,
        companies: data.companies,
        shownAt: now,
    };


    const update = {
        $setOnInsert: {
            ...insertFields,
        },
    };

    if (data.event === "shown") {
        update.$setOnInsert.status = "shown";
    } else {
        const statusTime = {
            accepted: "acceptedAt",
            completed: "completedAt",
            dismissed: "dismissedAt",
        }[data.event];

        const existing = await BrainInteraction.findOne(filter).lean();

        if (
            existing &&
            STATUS_RANK[existing.status] > STATUS_RANK[data.event]
        ) {
            return {
                interaction: existing,
                replayed: true,
            };
        }

        update.$set = {
            [statusTime]: now,
            status: data.event,
        };
    }


    try {
        const interaction = await BrainInteraction.findOneAndUpdate(
            filter,
            update,
            {
                upsert: true,
                returnDocument: "after",
                setDefaultsOnInsert: false,
                runValidators: true,
            }
        ).lean();

        return {
            interaction,
            replayed: false,
        };
    } catch (error) {
        if (error?.code === 11000) {
            const interaction = await BrainInteraction.findOne(
                filter
            ).lean();

            if (interaction) {
                return {
                    interaction,
                    replayed: true,
                };
            }
        }

        throw error;
    }
}


/**
 * Retrieves raw recommendation interaction records for one user.
 *
 * Only records from the last 90 days are considered.
 * This function does not calculate behavior metrics.
 */
export async function getBehaviorRecords({
    userId,
    now = new Date(),
    limit = DEFAULT_RECORD_LIMIT,
} = {}) {
    validateUserAndDate(userId, now);

    const since = new Date(
        now.getTime() -
            BEHAVIOR_WINDOW_DAYS * 24 * 60 * 60 * 1000
    );

    const safeLimit = normalizeLimit(limit);

    return BrainInteraction.find({
        user: userId,
        shownAt: {
            $gte: since,
            $lte: now,
        },
    })
        .sort({
            shownAt: -1,
        })
        .limit(safeLimit)
        .select(
            [
                "status",
                "recommendationType",
                "problemNumber",
                "topic",
                "topics",
                "difficulty",
                "companies",
                "shownAt",
                "acceptedAt",
                "completedAt",
                "dismissedAt",
            ].join(" ")
        )
        .lean();
}

/**
 * Returns aggregated behavior signals.
 *
 * This maintains a convenient aggregated interface for consumers
 * that need behavior analytics rather than raw interaction records.
 */
export async function getBehaviorSignals({
    userId,
    now = new Date(),
    limit = DEFAULT_RECORD_LIMIT,
} = {}) {
    const records = await getBehaviorRecords({
        userId,
        now,
        limit,
    });

    const profile = buildBehaviorProfile(records);

    // Preserve compatibility with consumers using dismissed problem numbers.
    const dismissedProblemNumbers = [
        ...new Set(
            records
                .filter(
                    (record) =>
                        record.dismissedAt != null ||
                        record.status === "dismissed"
                )
                .map((record) => record.problemNumber)
                .filter(Number.isSafeInteger)
        ),
    ].sort((a, b) => a - b);

    return {
        windowDays: BEHAVIOR_WINDOW_DAYS,
        ...profile,
        dismissedProblemNumbers,
    };
}
