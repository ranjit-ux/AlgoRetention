import Problem from "../../models/Problem.js";
import RevisionRecord from "../../models/RevisionRecord.js";
import User from "../../models/User.js";
import CompanyQuestionMapping from "../../models/CompanyQuestionMapping.js";
import QuestionCatalog from "../../models/QuestionCatalog.js";
import { buildCandidateState } from "../candidateState.js";

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Builds the authenticated user's learning state and retrieves
 * company-relevant questions for future recommendations.
 */
export async function getCandidateState({
    userId,
    now = new Date(),
} = {}) {
    if (!userId) {
        throw new TypeError("userId is required.");
    }

    if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
        throw new TypeError("now must be a valid Date.");
    }

    const [user, problems, reviews] = await Promise.all([
        User.findById(userId)
            .select("targetCompanies")
            .lean(),

        Problem.find({ user: userId })
            .select(
                [
                    "_id",
                    "title",
                    "problemNumber",
                    "link",
                    "topic",
                    "topics",
                    "customTopic",
                    "difficulty",
                    "status",
                    "companies",
                    "nextRevisionDate",
                    "lastRevisionDate",
                    "repetition",
                    "interval",
                    "easinessFactor",
                    "revisionCount",
                    "successfulRevisions",
                    "failedRevisions",
                ].join(" ")
            )
            .lean(),

        RevisionRecord.find({ user: userId })
            .select(
                [
                    "_id",
                    "problem",
                    "quality",
                    "revisionDate",
                    "intervalBefore",
                    "intervalAfter",
                    "repetitionBefore",
                    "repetitionAfter",
                ].join(" ")
            )
            .sort({ revisionDate: 1 })
            .lean(),
    ]);

    const targetCompanies = Array.isArray(user?.targetCompanies)
        ? user.targetCompanies
        : [];


    const existingProblemNumbers = new Set(
        problems
            .map((problem) => Number(problem.problemNumber))
            .filter(
                (problemNumber) =>
                    Number.isSafeInteger(problemNumber) &&
                    problemNumber > 0
            )
    );


    let practiceQuestions = [];

    if (targetCompanies.length > 0) {
        const companyConditions = targetCompanies
            .filter(
                (company) =>
                    typeof company === "string" &&
                    company.trim().length > 0
            )
            .map((company) => ({
                "companies.company": {
                    $regex: `^${escapeRegex(company.trim())}$`,
                    $options: "i",
                },
            }));

        if (companyConditions.length > 0) {
            const mappings = await CompanyQuestionMapping.find({
                $or: companyConditions,
            })
                .select("problemNumber title companies")
                .lean();

            const relevantMappings = mappings
                .filter(
                    (mapping) =>
                        Number.isSafeInteger(mapping.problemNumber) &&
                        !existingProblemNumbers.has(mapping.problemNumber)
                )
                .map((mapping) => {
                    const relevantCompanies = (
                        mapping.companies || []
                    ).filter((item) =>
                        targetCompanies.some(
                            (company) =>
                                company.trim().toLowerCase() ===
                                String(item.company).trim().toLowerCase()
                        )
                    );

                    return {
                        problemNumber: mapping.problemNumber,
                        companies: relevantCompanies,
                        companyFrequency: relevantCompanies.reduce(
                            (total, item) =>
                                total + Math.max(0, Number(item.frequency) || 0),
                            0
                        ),
                    };
                });

            const mappingByNumber = new Map(
                relevantMappings.map((mapping) => [
                    mapping.problemNumber,
                    mapping,
                ])
            );

            const problemNumbers = relevantMappings.map(
                (mapping) => mapping.problemNumber
            );

            if (problemNumbers.length > 0) {
                const catalogQuestions = await QuestionCatalog.find({
                    problemNumber: { $in: problemNumbers },
                })
                    .select(
                        "problemNumber title titleSlug link difficulty topicTags isPaidOnly"
                    )
                    .lean();

                practiceQuestions = catalogQuestions.map((question) => {
                    const mapping = mappingByNumber.get(
                        question.problemNumber
                    );

                    return {
                        problemNumber: question.problemNumber,
                        title: question.title,
                        link: question.link,
                        difficulty: question.difficulty,
                        topicTags: question.topicTags || [],
                        topic: question.topicTags?.[0]?.name || "Uncategorized",
                        companies: mapping?.companies || [],
                        companyFrequency: mapping?.companyFrequency || 0,
                        isPaidOnly: Boolean(question.isPaidOnly),
                    };
                });
            }
        }
    }

    return buildCandidateState({
        problems,
        reviews,
        now,
        targetCompanies,
        practiceQuestions,
    });
}