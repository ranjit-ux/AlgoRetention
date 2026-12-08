
import { randomUUID } from "node:crypto";

import { getCandidateState } from "./candidateState.service.js";
import { getBehaviorRecords } from "./brainInteraction.service.js";

import { buildBehaviorProfile } from "../behaviorProfile.js";
import { getNextAction } from "../nextAction.js";

/**
 * Generates a personalized next action using:
 *
 * 1. Persisted problems and revision history.
 * 2. Historical recommendation interactions.
 * 3. An aggregated behavior profile.
 *
 * Learning evidence and behavior evidence remain separate.
 */
export async function getNextActionForUser({
    userId,
    now = new Date(),
} = {}) {
    if (!userId) {
        throw new TypeError("userId is required.");
    }

    if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
        throw new TypeError("now must be a valid Date.");
    }

    // These reads are independent and can execute concurrently.
    const [candidateState, behaviorRecords] = await Promise.all([
        getCandidateState({
            userId,
            now,
        }),

        getBehaviorRecords({
            userId,
            now,
        }),
    ]);

    // Convert raw interaction records into a clean behavior profile.
    const behaviorProfile = buildBehaviorProfile(behaviorRecords);

    // Ranking receives learning evidence and behavior evidence separately.
    const recommendation = getNextAction(
        candidateState,
        behaviorProfile
    );

    const recommendationId = recommendation
        ? randomUUID()
        : null;

    return {
        version: candidateState.version ?? "laddr-brain-v1",
        generatedAt: now.toISOString(),
        recommendationId,
        recommendation,
        summary: candidateState.summary,
    };
}
