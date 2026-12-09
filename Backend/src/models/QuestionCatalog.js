import mongoose from "mongoose";

const questionCatalogSchema = new mongoose.Schema(
    {
        problemNumber: {
            type: Number,
            required: true,
            unique: true,
            min: 1,
            index: true,
        },
        title: {
            type: String,
            required: true,
            trim: true,
        },
        titleSlug: {
            type: String,
            required: true,
            trim: true,
        },
        link: {
            type: String,
            required: true,
        },
        difficulty: {
            type: String,
            enum: ["Easy", "Medium", "Hard"],
            required: true,
        },
        topicTags: [
            {
                name: { type: String, required: true },
                slug: { type: String, required: true },
            },
        ],
        isPaidOnly: {
            type: Boolean,
            default: false,
        },
        source: {
            type: String,
            default: "leetcode",
        },
    },
    { timestamps: true }
);

questionCatalogSchema.index({ title: "text" });

export default mongoose.model(
    "QuestionCatalog",
    questionCatalogSchema
);
