import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../src/config/db.js";
import Problem from "../src/models/Problem.js";

async function verifyProblemTopics() {
    try {
        await connectDB();

        const total = await Problem.countDocuments();

        const withTopics = await Problem.countDocuments({
            topics: { $exists: true, $ne: [] },
        });

        const withoutTopics = await Problem.countDocuments({
            $or: [
                { topics: { $exists: false } },
                { topics: { $size: 0 } },
            ],
        });

        const samples = await Problem.find({
            topics: { $exists: true, $ne: [] },
        })
            .select("title problemNumber topic topics")
            .limit(10)
            .lean();

        console.log("\nLADDR TOPIC VERIFICATION");
        console.log("-----------------------");
        console.table({
            totalProblems: total,
            withTopics,
            withoutTopics,
        });

        console.log("\nSAMPLE MIGRATED RECORDS");
        console.table(
            samples.map((problem) => ({
                problemNumber: problem.problemNumber,
                title: problem.title,
                primaryTopic: problem.topic,
                topics: problem.topics.join(", "),
            }))
        );
    } catch (error) {
        console.error("Verification failed:", error);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

verifyProblemTopics();