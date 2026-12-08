import mongoose from "mongoose";

const dailyPlanTaskSchema = new mongoose.Schema(
    {
        taskKey: {
            type: String,
            required: true,
            trim: true,
        },

        type: {
            type: String,
            enum: ["revision", "new"],
            required: true,
        },

        problemNumber: {
            type: Number,
            required: true,
            min: 1,
        },

        problem: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Problem",
            default: null,
        },

        title: {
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

        topic: {
            type: String,
            default: "Uncategorized",
        },

        companies: {
            type: [String],
            default: [],
        },

        status: {
            type: String,
            enum: ["pending", "completed"],
            default: "pending",
        },

        completedAt: {
            type: Date,
            default: null,
        },
    },
    {
        _id: true,
    }
);

const dailyPlanSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        // Local calendar date in YYYY-MM-DD format.
        planDate: {
            type: String,
            required: true,
            match: /^\d{4}-\d{2}-\d{2}$/,
        },

        tasks: {
            type: [dailyPlanTaskSchema],
            default: [],
        },

        generatedAt: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    }
);

// One persisted plan per user per calendar date.
dailyPlanSchema.index(
    { user: 1, planDate: 1 },
    { unique: true }
);

const DailyPlan = mongoose.model("DailyPlan", dailyPlanSchema);

export default DailyPlan;