
import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../src/config/db.js";
import Problem from "../src/models/Problem.js";
import QuestionCatalog from "../src/models/QuestionCatalog.js";

const APPLY_CHANGES = process.argv.includes("--apply");
const BATCH_SIZE = 500;

function normalizeTopics(topicTags = []) {
    const unique = new Map();

    for (const tag of topicTags) {
        const name = String(tag?.name ?? "").trim();

        if (!name) continue;

        const key = name.toLowerCase();

        if (!unique.has(key)) {
            unique.set(key, name);
        }
    }

    return [...unique.values()];
}

function sameTopics(existing = [], official = []) {
    return (
        Array.isArray(existing) &&
        existing.length === official.length &&
        existing.every((topic, index) => topic === official[index])
    );
}

async function migrateProblemTopics() {
    try {
        await connectDB();

        console.log("\nLADDR MULTI-TOPIC MIGRATION");
        console.log("---------------------------");
        console.log(
            APPLY_CHANGES
                ? "MODE: APPLY"
                : "MODE: DRY RUN (NO DATABASE WRITES)"
        );

        const problems = await Problem.find({})
            .select("_id problemNumber topic topics")
            .lean();

        console.log(`\nTotal saved problems: ${problems.length}`);

        const problemNumbers = [
            ...new Set(
                problems
                    .map((problem) => Number(problem.problemNumber))
                    .filter(
                        (number) =>
                            Number.isSafeInteger(number) && number > 0
                    )
            ),
        ];

        const catalogQuestions = await QuestionCatalog.find({
            problemNumber: { $in: problemNumbers },
        })
            .select("problemNumber topicTags")
            .lean();

        const catalogByNumber = new Map(
            catalogQuestions.map((question) => [
                Number(question.problemNumber),
                question,
            ])
        );

        let matched = 0;
        let alreadyCorrect = 0;
        let needsMigration = 0;
        let missingCatalog = 0;
        let missingOfficialTopics = 0;
        let primaryTopicRepairs = 0;

        const operations = [];

        for (const problem of problems) {
            const catalog = catalogByNumber.get(
                Number(problem.problemNumber)
            );

            if (!catalog) {
                missingCatalog++;
                continue;
            }

            matched++;

            const officialTopics = normalizeTopics(
                catalog.topicTags
            );

            if (officialTopics.length === 0) {
                missingOfficialTopics++;
                continue;
            }

            const currentTopics = Array.isArray(problem.topics)
                ? problem.topics
                : [];

            const topicsMatch = sameTopics(
                currentTopics,
                officialTopics
            );

            const currentPrimaryTopic =
                String(problem.topic ?? "").trim();

            const primaryTopic =
                currentPrimaryTopic || officialTopics[0];

            const primaryNeedsRepair = !currentPrimaryTopic;

            if (topicsMatch && !primaryNeedsRepair) {
                alreadyCorrect++;
                continue;
            }

            needsMigration++;

            if (primaryNeedsRepair) {
                primaryTopicRepairs++;
            }

            const update = {
                topics: officialTopics,
            };

            if (primaryNeedsRepair) {
                update.topic = primaryTopic;
            }

            operations.push({
                updateOne: {
                    filter: { _id: problem._id },
                    update: {
                        $set: update,
                    },
                },
            });
        }

        console.log("\nMIGRATION SUMMARY");
        console.log("-----------------");

        console.table({
            totalProblems: problems.length,
            matchedWithCatalog: matched,
            alreadyCorrect,
            needingMigration: needsMigration,
            missingCatalog,
            missingOfficialTopics,
            primaryTopicRepairs,
        });

        if (!APPLY_CHANGES) {
            console.log(
                "\nDry run complete. No database records were modified."
            );
            console.log(
                "Review these counts before running with --apply."
            );
            return;
        }

        if (operations.length === 0) {
            console.log("\nNothing to migrate.");
            return;
        }

        console.log("\nApplying migration...");

        let modified = 0;

        for (
            let index = 0;
            index < operations.length;
            index += BATCH_SIZE
        ) {
            const batch = operations.slice(
                index,
                index + BATCH_SIZE
            );

            const result = await Problem.bulkWrite(batch, {
                ordered: false,
            });

            modified += result.modifiedCount ?? 0;

            console.log(
                `Processed ${Math.min(
                    index + batch.length,
                    operations.length
                )}/${operations.length}`
            );
        }

        console.log("\nMIGRATION COMPLETED");
        console.log({
            attempted: operations.length,
            modified,
        });
    } finally {
        await mongoose.disconnect();
    }
}

migrateProblemTopics().catch((error) => {
    console.error("\nMigration failed:", error);
    process.exitCode = 1;
});
