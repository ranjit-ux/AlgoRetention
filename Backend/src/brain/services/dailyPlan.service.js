import DailyPlan from "../../models/DailyPlan.js";
import Problem from "../../models/Problem.js";
import QuestionCatalog from "../../models/QuestionCatalog.js";
import CompanyQuestionMapping from "../../models/CompanyQuestionMapping.js";
import User from "../../models/User.js";


const MAX_DAILY_TASKS = 8;
const MIN_DAILY_TASKS = 3;
const DEFAULT_DAILY_TASKS = 5;
const MAX_REVISION_TASKS = 4;

function getLocalDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getEndOfDay(date) {
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    return end;
}

function normalize(value) {
    return String(value ?? "").trim().toLowerCase();
}

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function createTaskKey(type, problemNumber) {
    return `${type}:${problemNumber}`;
}

function selectWithHardCap(items, limit, initialHardCount = 0) {
    const selected = [];
    let hardCount = initialHardCount;

    for (const item of items) {
        if (selected.length >= limit) break;

        const difficulty =
            item.difficulty ?? item.question?.difficulty;

        if (difficulty === "Hard" && hardCount >= 2) {
            continue;
        }

        selected.push(item);

        if (difficulty === "Hard") {
            hardCount++;
        }
    }

    return selected;
}

function toRevisionTask(problem) {
    return {
        taskKey: createTaskKey("revision", problem.problemNumber),
        type: "revision",
        problemNumber: problem.problemNumber,
        problem: problem._id,
        title: problem.title,
        link: problem.link || "",
        difficulty: problem.difficulty,
        topic: problem.topic || "Uncategorized",
        companies: (problem.companies || []).map(
            (item) => item.company
        ),
        status: "pending",
        completedAt: null,
    };
}

function toNewQuestionTask(question, mapping) {
    const companies = (mapping?.companies || []).map(
        (item) => item.company
    );

    return {
        taskKey: createTaskKey("new", question.problemNumber),
        type: "new",
        problemNumber: question.problemNumber,
        problem: null,
        title: question.title,
        link: question.link,
        difficulty: question.difficulty,
        topic: question.topicTags?.[0]?.name || "Uncategorized",
        companies,
        status: "pending",
        completedAt: null,
    };
}

function scoreQuestion(question, mapping, targetCompanies, weakTopics) {
    const targetSet = new Set(targetCompanies.map(normalize));

    const matchingCompanies = (mapping?.companies || []).filter(
        (item) => targetSet.has(normalize(item.company))
    );

    const companyFrequency = matchingCompanies.reduce(
        (total, item) =>
            total + Math.max(0, Number(item.frequency) || 0),
        0
    );

    const topicMatch = (question.topicTags || []).some(
        (tag) => weakTopics.has(normalize(tag.name))
    );

    const difficultyBonus = {
        Easy: 15,
        Medium: 10,
        Hard: 0,
    };

    return (
        (topicMatch ? 100 : 0) +
        Math.min(companyFrequency, 100) +
        (matchingCompanies.length > 0 ? 20 : 0) +
        (difficultyBonus[question.difficulty] ?? 0)
    );
}

async function generateTasks({ userId, now }) {
    const endOfDay = getEndOfDay(now);

    const [user, problems] = await Promise.all([
        User.findById(userId)
            .select("targetCompanies")
            .lean(),

        Problem.find({ user: userId })
            .select(
                "_id problemNumber title link difficulty topic companies status nextRevisionDate"
            )
            .lean(),
    ]);

    const targetCompanies = Array.isArray(user?.targetCompanies)
        ? user.targetCompanies.filter(
            (company) => typeof company === "string" && company.trim()
        )
        : [];

    const problemNumbers = new Set(
        problems.map((problem) => Number(problem.problemNumber))
    );

    // Prioritize urgent revisions without letting them consume the entire plan.
    const dueProblems = problems
        .filter((problem) => {
            if (
                problem.status === "Forgotten" ||
                problem.status === "Needs Revision"
            ) {
                return true;
            }

            if (!problem.nextRevisionDate) return false;

            const nextDate = new Date(problem.nextRevisionDate);

            return (
                !Number.isNaN(nextDate.getTime()) &&
                nextDate <= endOfDay
            );
        })
        .sort((a, b) => {
            const statusPriority = (problem) =>
                problem.status === "Forgotten" ? 0 :
                problem.status === "Needs Revision" ? 1 : 2;

            return (
                statusPriority(a) - statusPriority(b) ||
                new Date(a.nextRevisionDate || 0) -
                    new Date(b.nextRevisionDate || 0)
            );
        });

    const revisionTasks = selectWithHardCap(
        dueProblems,
        MAX_REVISION_TASKS
    ).map(toRevisionTask);

    const tasks = [...revisionTasks];

    // Derive weak topics from problems that need revision.
    const weakTopics = new Set(
        problems
            .filter(
                (problem) =>
                    problem.status === "Forgotten" ||
                    problem.status === "Needs Revision"
            )
            .map((problem) => normalize(problem.topic))
            .filter(Boolean)
    );

    // Load company mappings only for the user's selected companies.
    let mappings = [];

    if (targetCompanies.length > 0) {
        const conditions = targetCompanies.map((company) => ({
            "companies.company": {
                $regex: `^${escapeRegex(company.trim())}$`,
                $options: "i",
            },
        }));

        mappings = await CompanyQuestionMapping.find({
            $or: conditions,
        })
            .select("problemNumber companies")
            .lean();
    }

    const mappingByNumber = new Map(
        mappings.map((mapping) => [
            Number(mapping.problemNumber),
            mapping,
        ])
    );

    // Use the full catalog for new questions, not only company mappings.
    const catalogQuestions = await QuestionCatalog.find({
        isPaidOnly: false,
        problemNumber: { $nin: [...problemNumbers] },
    })
        .select(
            "problemNumber title link difficulty topicTags isPaidOnly"
        )
        .lean();

    const rankedQuestions = catalogQuestions
        .map((question) => {
            const mapping = mappingByNumber.get(
                Number(question.problemNumber)
            );

            return {
                question,
                mapping,
                score: scoreQuestion(
                    question,
                    mapping,
                    targetCompanies,
                    weakTopics
                ),
            };
        })
        .sort(
            (a, b) =>
                b.score - a.score ||
                a.question.problemNumber - b.question.problemNumber
        );

    const desiredTaskCount = Math.min(
        MAX_DAILY_TASKS,
        Math.max(
            MIN_DAILY_TASKS,
            DEFAULT_DAILY_TASKS,
            tasks.length
        )
    );

    const slotsRemaining = Math.max(
        0,
        desiredTaskCount - tasks.length
    );

    const currentHardCount = tasks.filter(
    (task) => task.difficulty === "Hard"
).length;

    const selectedQuestions = selectWithHardCap(
            rankedQuestions,
            slotsRemaining,
            currentHardCount
        ).map(({ question, mapping }) =>
            toNewQuestionTask(question, mapping)
        );

    tasks.push(...selectedQuestions);

    return tasks;
}

export async function getOrCreateDailyPlan({
    userId,
    now = new Date(),
} = {}) {
    if (!userId) {
        throw new TypeError("userId is required.");
    }

    if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
        throw new TypeError("now must be a valid Date.");
    }

    const planDate = getLocalDateKey(now);

    const existingPlan = await DailyPlan.findOne({
        user: userId,
        planDate,
    }).lean();

    if (existingPlan) {
        return existingPlan;
    }

    const tasks = await generateTasks({ userId, now });

    try {
        const plan = await DailyPlan.create({
            user: userId,
            planDate,
            tasks,
            generatedAt: now,
        });

        return plan.toObject();
    } catch (error) {
        // Concurrent requests may both generate a plan.
        // The unique index allows only one to persist.
        if (error?.code === 11000) {
            const winningPlan = await DailyPlan.findOne({
                user: userId,
                planDate,
            }).lean();

            if (winningPlan) return winningPlan;
        }

        throw error;
    }
}