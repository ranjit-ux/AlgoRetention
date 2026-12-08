
const REPEATED_ACTION_THRESHOLD = 2;

const EVENT_TIMESTAMP_FIELDS = Object.freeze({
    accepted: "acceptedAt",
    completed: "completedAt",
    dismissed: "dismissedAt",
});

function normalizeKey(value) {
    return typeof value === "string" ? value.trim() : "";
}

/**
 * Determine whether an interaction contains evidence of an event.
 *
 * Prefer timestamps because they preserve the lifecycle after status
 * advances. Fall back to status for older records without timestamps.
 */
function hasEvent(record, event) {
    const timestampField = EVENT_TIMESTAMP_FIELDS[event];

    if (!timestampField) {
        return false;
    }

    if (record[timestampField] != null) {
        return true;
    }

    return record.status === event;
}

function createCounter() {
    return {
        shown: 0,
        accepted: 0,
        completed: 0,
        dismissed: 0,
        completedWithoutAcceptance: 0,
    };
}

function calculateRate(numerator, denominator) {
    if (denominator <= 0) {
        return null;
    }

    return numerator / denominator;
}

function getEvents(record) {
    return {
        accepted: hasEvent(record, "accepted"),
        completed: hasEvent(record, "completed"),
        dismissed: hasEvent(record, "dismissed"),
    };
}

function addRecordToCounter(counter, events) {
    counter.shown += 1;

    if (events.accepted) {
        counter.accepted += 1;
    }

    if (events.completed) {
        counter.completed += 1;
    }

    if (events.dismissed) {
        counter.dismissed += 1;
    }

    if (events.completed && !events.accepted) {
        counter.completedWithoutAcceptance += 1;
    }
}

/**
 * Convert event counts into rates.
 *
 * Follow-through excludes completions without recorded acceptance.
 * Rates are decimals between 0 and 1, or null when unavailable.
 */
function finalizeCounter(counter) {
    const completedAfterAcceptance = Math.max(
        0,
        counter.completed - counter.completedWithoutAcceptance
    );

    return {
        ...counter,

        acceptanceRate: calculateRate(
            counter.accepted,
            counter.shown
        ),

        followThroughRate: calculateRate(
            completedAfterAcceptance,
            counter.accepted
        ),

        dismissalRate: calculateRate(
            counter.dismissed,
            counter.shown
        ),
    };
}

/**
 * Aggregate an interaction into a named group.
 */
function addToGroup(groups, key, events) {
    if (!key) {
        return;
    }

    groups[key] ??= createCounter();

    addRecordToCounter(groups[key], events);
}

/**
 * Finalize every group in an aggregation map.
 */
function finalizeGroups(groups) {
    return Object.fromEntries(
        Object.entries(groups).map(([key, counter]) => [
            key,
            finalizeCounter(counter),
        ])
    );
}

/**
 * Build repeated-exposure and repeated-dismissal signals.
 *
 * Repeated exposure is not automatically negative behavior.
 * Repeated dismissal is a signal about the exact problem only.
 */
function buildRepeatedProblemSignals(records) {
    const problems = new Map();

    for (const record of records) {
        if (!record || typeof record !== "object") {
            continue;
        }

        if (!Number.isSafeInteger(record.problemNumber)) {
            continue;
        }

        const problemNumber = record.problemNumber;

        if (!problems.has(problemNumber)) {
            problems.set(problemNumber, {
                problemNumber,
                recommendationCount: 0,
                dismissedCount: 0,
            });
        }

        const entry = problems.get(problemNumber);

        entry.recommendationCount += 1;

        if (hasEvent(record, "dismissed")) {
            entry.dismissedCount += 1;
        }
    }

    const repeatedRecommendations = [];
    const repeatedDismissals = [];

    for (const entry of problems.values()) {
        if (
            entry.recommendationCount >= REPEATED_ACTION_THRESHOLD
        ) {
            repeatedRecommendations.push(entry);
        }

        if (
            entry.dismissedCount >= REPEATED_ACTION_THRESHOLD
        ) {
            repeatedDismissals.push(entry);
        }
    }

    repeatedRecommendations.sort(
        (a, b) =>
            b.recommendationCount - a.recommendationCount ||
            a.problemNumber - b.problemNumber
    );

    repeatedDismissals.sort(
        (a, b) =>
            b.dismissedCount - a.dismissedCount ||
            b.recommendationCount - a.recommendationCount ||
            a.problemNumber - b.problemNumber
    );

    return {
        repeatedRecommendations,
        repeatedDismissals,
    };
}

/**
 * Builds a deterministic behavioral profile from persisted
 * recommendation interactions.
 *
 * IMPORTANT:
 * - Input records must already be scoped to one user.
 * - Input records must already be filtered to the intended time window.
 * - One record represents one recommendation impression.
 * - Event timestamps preserve lifecycle history.
 * - Behavior is not evidence of mastery or problem-solving ability.
 *
 * Returned rates are decimals between 0 and 1.
 * A null rate means the denominator has no supporting evidence.
 */
export function buildBehaviorProfile(interactions = []) {
    if (!Array.isArray(interactions)) {
        throw new TypeError("interactions must be an array.");
    }

    const totals = createCounter();

    const byType = {};
    const byTopic = {};
    const byDifficulty = {};
    const byCompany = {};

    const validRecords = interactions.filter(
        (record) =>
            record !== null &&
            typeof record === "object" &&
            !Array.isArray(record)
    );

    for (const record of validRecords) {
        const events = getEvents(record);

        // Overall behavior.
        addRecordToCounter(totals, events);

        // Recommendation type.
        addToGroup(
            byType,
            normalizeKey(record.recommendationType),
            events
        );

        // Topic.
        // Attribute one recommendation to every unique topic,
        // without multiplying overall behavior counts.
        const incomingTopics = Array.isArray(record.topics)
            ? record.topics
            : [];

        const topicValues = [
            ...incomingTopics,
            record.topic,
        ];

        const uniqueTopics = new Map();

        for (const value of topicValues) {
            const topic = normalizeKey(value);

            if (!topic) {
                continue;
            }

            const normalizedKey = topic.toLowerCase();

            if (!uniqueTopics.has(normalizedKey)) {
                uniqueTopics.set(normalizedKey, topic);
            }
        }

        for (const topic of uniqueTopics.values()) {
            addToGroup(byTopic, topic, events);
        }

        // Difficulty.
        addToGroup(
            byDifficulty,
            normalizeKey(record.difficulty),
            events
        );

        // A recommendation can be associated with multiple companies.
        const companies = Array.isArray(record.companies)
            ? record.companies
            : [];

        const uniqueCompanies = new Set(
            companies
                .map(normalizeKey)
                .filter(Boolean)
        );

        for (const company of uniqueCompanies) {
            addToGroup(byCompany, company, events);
        }
    }

    const {
        repeatedRecommendations,
        repeatedDismissals,
    } = buildRepeatedProblemSignals(validRecords);

    const finalizedTotals = finalizeCounter(totals);

    const completedAfterAcceptance = Math.max(
        0,
        totals.completed - totals.completedWithoutAcceptance
    );

    return {
        evidenceCount: validRecords.length,

        totals: finalizedTotals,

        rates: {
            acceptanceRate: calculateRate(
                totals.accepted,
                totals.shown
            ),

            followThroughRate: calculateRate(
                completedAfterAcceptance,
                totals.accepted
            ),

            dismissalRate: calculateRate(
                totals.dismissed,
                totals.shown
            ),
        },

        byType: finalizeGroups(byType),

        byTopic: finalizeGroups(byTopic),

        byDifficulty: finalizeGroups(byDifficulty),

        byCompany: finalizeGroups(byCompany),

        repeatedRecommendations,

        repeatedDismissals,

        limitations: [
            "Behavior describes recorded recommendation responses, not learning ability or mastery.",
            "A shown recommendation without an explicit response is not treated as rejected.",
            "Acceptance indicates user intent, not successful problem solving.",
            "Completion indicates a recorded completion event, not verified recall or mastery.",
            "Follow-through measures completed recommendations among accepted recommendations.",
            "Completions without a recorded acceptance are counted separately.",
            "Repeated exposure does not necessarily indicate dissatisfaction.",
            "Repeated dismissals are signals about a specific problem, not proof of topic weakness.",
            "Behavioral signals depend on the completeness and accuracy of recorded interaction events.",
        ],
    };
}
