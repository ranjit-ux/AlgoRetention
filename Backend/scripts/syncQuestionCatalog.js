import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../src/config/db.js";
import QuestionCatalog from "../src/models/QuestionCatalog.js";

const DATASET_URL =
    "https://raw.githubusercontent.com/noworneverev/leetcode-api/main/data/leetcode_questions.json";

const BATCH_SIZE = 500;

function slugify(value) {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

function normalizeQuestion(record) {
    const question = record?.data?.question;

    if (!question) {
        return null;
    }

    const problemNumber = Number(question.questionFrontendId);
    const leetcodeQuestionId = Number(question.questionId);
    const title = question.title?.trim();
    const link = question.url?.trim();

    // This dataset doesn't provide titleSlug directly.
    // Extract it from the URL instead.
    let titleSlug = "";

    if (link) {
        const match = link.match(/\/problems\/([^/?#]+)\/?/);
        titleSlug = match?.[1] ?? "";
    }

    const difficulty = question.difficulty;

    if (
        !Number.isSafeInteger(problemNumber) ||
        problemNumber < 1 ||
        !title ||
        !titleSlug ||
        !["Easy", "Medium", "Hard"].includes(difficulty)
    ) {
        return null;
    }

    const topicTags = Array.isArray(question.topicTags)
        ? question.topicTags
            .filter((tag) => tag?.name)
            .map((tag) => ({
                name: tag.name.trim(),
                slug: tag.name
                    .trim()
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-|-$/g, ""),
            }))
        : [];

    return {
        problemNumber,
        leetcodeQuestionId:
            Number.isSafeInteger(leetcodeQuestionId) &&
            leetcodeQuestionId > 0
                ? leetcodeQuestionId
                : undefined,
        title,
        titleSlug,
        link: link || `https://leetcode.com/problems/${titleSlug}/`,
        difficulty,
        isPaidOnly: Boolean(question.isPaidOnly),
        topicTags,
        source: "leetcode",
    };
}

async function fetchDataset() {
    const response = await fetch(DATASET_URL, {
        headers: {
            Accept: "application/json",
            "User-Agent": "Laddr-QuestionCatalog/1.0",
        },
        signal: AbortSignal.timeout(60000),
    });

    if (!response.ok) {
        throw new Error(
            `Dataset request failed with HTTP ${response.status}`
        );
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
        throw new Error(
            "Unexpected dataset format: expected a JSON array."
        );
    }

    return data;
}

async function syncCatalog() {
    try {
        await connectDB();

        console.log("Downloading LeetCode question dataset...");

        const records = await fetchDataset();

        console.log(`Downloaded ${records.length} records.`);

        const questions = records
            .map(normalizeQuestion)
            .filter(Boolean);

        // Avoid writing duplicate problem numbers.
        const uniqueQuestions = [
            ...new Map(
                questions.map((question) => [
                    question.problemNumber,
                    question,
                ])
            ).values(),
        ];

        if (uniqueQuestions.length === 0) {
            throw new Error(
                "No valid questions found. Existing catalogue was not modified."
            );
        }

        console.log(
            `Validated ${uniqueQuestions.length} unique questions.`
        );

        let inserted = 0;
        let updated = 0;

        for (
            let i = 0;
            i < uniqueQuestions.length;
            i += BATCH_SIZE
        ) {
            const batch = uniqueQuestions.slice(
                i,
                i + BATCH_SIZE
            );

            const operations = batch.map((question) => {
                const {
                    problemNumber,
                    ...catalogueFields
                } = question;

                return {
                    updateOne: {
                        filter: { problemNumber },
                        update: {
                            $set: catalogueFields,
                            $setOnInsert: {
                                problemNumber,
                            },
                        },
                        upsert: true,
                    },
                };
            });

            const result = await QuestionCatalog.bulkWrite(
                operations,
                { ordered: false }
            );

            inserted += result.upsertedCount ?? 0;
            updated += result.modifiedCount ?? 0;

            console.log(
                `Processed ${Math.min(
                    i + batch.length,
                    uniqueQuestions.length
                )}/${uniqueQuestions.length}`
            );
        }

        console.log("\nCatalogue sync completed.");
        console.log({
            datasetRecords: records.length,
            validQuestions: uniqueQuestions.length,
            inserted,
            updated,
        });

    } finally {
        await mongoose.disconnect();
    }
}

syncCatalog().catch((error) => {
    console.error("Catalogue sync failed:", error.message);
    process.exitCode = 1;
});