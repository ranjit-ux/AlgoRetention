import QuestionCatalog from "../models/QuestionCatalog.js";

export async function getCatalogQuestion(req, res) {
    const problemNumber = Number(req.params.problemNumber);

    if (!Number.isSafeInteger(problemNumber) || problemNumber < 1) {
        return res.status(400).json({
            success: false,
            message: "Invalid LeetCode question number.",
        });
    }

    try {
        const question = await QuestionCatalog.findOne({
            problemNumber,
        }).lean();

        if (!question) {
            return res.status(404).json({
                success: false,
                message: `Question #${problemNumber} is not in the catalogue.`,
            });
        }

        return res.status(200).json({
            success: true,
            question: {
                problemNumber: question.problemNumber,
                title: question.title,
                link: question.link,
                difficulty: question.difficulty,
                topic: question.topicTags?.[0]?.name ?? "",
                topicTags: question.topicTags ?? [],
                isPaidOnly: question.isPaidOnly,
                source: question.source,
            },
        });
    } catch (error) {
        console.error("Catalogue lookup failed:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to look up this question.",
        });
    }
}
