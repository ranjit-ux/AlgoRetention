import mongoose from "mongoose";

import Problem from "../models/Problem.js";
import RevisionRecord from "../models/RevisionRecord.js";
import { calculateSM2 } from "../utils/sm2.js";

export class RevisionServiceError extends Error {
    constructor(message, statusCode = 500) {
        super(message);
        this.name = "RevisionServiceError";
        this.statusCode = statusCode;
    }
}

const findExistingRequest = async (userId, idempotencyKey) => {
    if (!idempotencyKey) {
        return null;
    }

    return RevisionRecord.findOne({
        user: userId,
        idempotencyKey,
    });
};

const replayOrReject = (existing, { problemId, quality }) => {
    if (
        String(existing.problem) !== String(problemId) ||
        existing.quality !== quality
    ) {
        throw new RevisionServiceError(
            "Idempotency key was already used for a different review",
            409
        );
    }

    if (existing.responseSnapshot) {
        return {
            ...existing.responseSnapshot,
            idempotentReplay: true,
        };
    }

    // Defensive fallback for records created before snapshots existed.
    return {
        revision: {
            quality: existing.quality,
            repetition: existing.repetitionAfter,
            interval: existing.intervalAfter,
            easinessFactor: existing.efAfter,
            nextRevisionDate: existing.nextRevisionDateAfter,
        },
        problem: null,
        idempotentReplay: true,
    };
};

export const recordRevision = async ({
    userId,
    problemId,
    quality,
    idempotencyKey,
    currentDate = new Date(),
}) => {
    if (![0, 3, 4, 5].includes(quality)) {
        throw new RevisionServiceError(
            "Quality must be 0, 3, 4 or 5",
            400
        );
    }

    if (!mongoose.isValidObjectId(problemId)) {
        throw new RevisionServiceError("Invalid problem ID", 400);
    }

    if (
        idempotencyKey !== undefined &&
        (
            typeof idempotencyKey !== "string" ||
            idempotencyKey.trim().length === 0 ||
            idempotencyKey.length > 128
        )
    ) {
        throw new RevisionServiceError(
            "Invalid Idempotency-Key header",
            400
        );
    }

    const normalizedKey = idempotencyKey?.trim();

    const existing = await findExistingRequest(userId, normalizedKey);

    if (existing) {
        return replayOrReject(existing, { problemId, quality });
    }

    const session = await mongoose.startSession();
    let result;

    try {
        await session.withTransaction(async () => {
            const problem = await Problem.findOne({
                _id: problemId,
                user: userId,
            }).session(session);

            if (!problem) {
                throw new RevisionServiceError("Problem not found", 404);
            }

            const intervalBefore = problem.interval;
            const efBefore = problem.easinessFactor;
            const repetitionBefore = problem.repetition;

            const sm2Result = calculateSM2(
                quality,
                problem.repetition,
                problem.interval,
                problem.easinessFactor,
                currentDate
            );

            problem.repetition = sm2Result.repetition;
            problem.interval = sm2Result.interval;
            problem.easinessFactor = sm2Result.easinessFactor;
            problem.nextRevisionDate = sm2Result.nextRevisionDate;
            problem.lastRevisionDate = currentDate;
            problem.revisionCount += 1;

            if (quality === 0) {
                problem.failedRevisions += 1;
                problem.status = "Forgotten";
            } else {
                problem.successfulRevisions += 1;
                problem.status = "Solved";
            }

            await problem.save({ session });

            const revisionResult = {
                quality,
                repetition: sm2Result.repetition,
                interval: sm2Result.interval,
                easinessFactor: sm2Result.easinessFactor,
                nextRevisionDate: sm2Result.nextRevisionDate,
            };

            const responseSnapshot = {
                revision: revisionResult,
                problem: problem.toObject(),
            };

            const revision = new RevisionRecord({
                user: userId,
                problem: problem._id,
                quality,
                intervalBefore,
                intervalAfter: sm2Result.interval,
                efBefore,
                efAfter: sm2Result.easinessFactor,
                repetitionBefore,
                repetitionAfter: sm2Result.repetition,
                revisionDate: currentDate,
                ...(normalizedKey
                    ? {
                        idempotencyKey: normalizedKey,
                        nextRevisionDateAfter: sm2Result.nextRevisionDate,
                        responseSnapshot,
                    }
                    : {}),
            });

            // The before-values must reflect the original scheduler state.
            // These values are assigned below from the saved revision inputs.
            await revision.save({ session });

            result = {
                revision: revisionResult,
                problem,
                idempotentReplay: false,
            };
        });

        return result;
    } catch (error) {
        if (error instanceof RevisionServiceError) {
            throw error;
        }

        // A concurrent request with the same key can hit the unique index.
        // After the winning transaction commits, replay its saved response.
        if (normalizedKey) {
            const existing = await findExistingRequest(userId, normalizedKey);

            if (existing) {
                return replayOrReject(existing, { problemId, quality });
            }
        }

        console.error("Failed to record revision:", error);

        throw new RevisionServiceError("Unable to record revision", 500);
    } finally {
        await session.endSession();
    }
};
