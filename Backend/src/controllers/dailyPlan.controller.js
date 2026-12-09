import mongoose from "mongoose";

import DailyPlan from "../models/DailyPlan.js";
import Problem from "../models/Problem.js";
import CompanyQuestionMapping from "../models/CompanyQuestionMapping.js";

import { getOrCreateDailyPlan } from "../brain/services/dailyPlan.service.js";
import { recordRevision } from "../services/revision.service.js";
import { calculateNextRevisionDate } from "../utils/calculateNextRevisionDate.js";

const VALID_QUALITIES = [0, 3, 4, 5];

function getLocalDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function isValidDateKey(value) {
    if (typeof value !== "string") return false;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
    );
}

export async function getDailyPlan(req, res) {
    try {
        const today = getLocalDateKey();
        const requestedDate = req.query.date || today;

        if (!isValidDateKey(requestedDate)) {
            return res.status(400).json({
                success: false,
                message: "Invalid date. Expected YYYY-MM-DD.",
            });
        }

        let plan;

        if (requestedDate === today) {
            // Only today's plan may be generated.
            plan = await getOrCreateDailyPlan({
                userId: req.user._id,
            });
        } else {
            // Historical and future dates must never trigger generation.
            plan = await DailyPlan.findOne({
                user: req.user._id,
                planDate: requestedDate,
            }).lean();
        }

        return res.status(200).json({
            success: true,
            plan: plan || null,
            date: requestedDate,
        });
    } catch (error) {
        console.error("Failed to get daily plan:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load daily plan.",
        });
    }
}

export async function getDailyPlanActivity(req, res) {
    try {
        const { startDate, endDate } = req.query;

        if (
            !isValidDateKey(startDate) ||
            !isValidDateKey(endDate) ||
            startDate > endDate
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid startDate and endDate are required.",
            });
        }

        const plans = await DailyPlan.find({
            user: req.user._id,
            planDate: {
                $gte: startDate,
                $lte: endDate,
            },
        })
            .select("planDate tasks.status")
            .sort({ planDate: 1 })
            .lean();

        const activity = plans.map((plan) => {
            const totalTasks = plan.tasks.length;
            const completedTasks = plan.tasks.filter(
                (task) => task.status === "completed"
            ).length;

            return {
                date: plan.planDate,
                totalTasks,
                completedTasks,
                completed: totalTasks > 0 && completedTasks === totalTasks,
            };
        });

        return res.status(200).json({
            success: true,
            activity,
        });
    } catch (error) {
        console.error("Failed to load daily plan activity:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load activity.",
        });
    }
}

export async function completeDailyPlanTask(req, res) {
    try {
        const { taskId } = req.params;
        const { quality } = req.body ?? {};

        if (!mongoose.isValidObjectId(taskId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID.",
            });
        }

        const today = getLocalDateKey();
        const requestedDate = req.query.date || today;

        if (!isValidDateKey(requestedDate)) {
            return res.status(400).json({
                success: false,
                message: "Invalid date. Expected YYYY-MM-DD.",
            });
        }

        let plan;

        if (requestedDate === today) {
            // Today's plan can be created if it doesn't exist.
            plan = await getOrCreateDailyPlan({
                userId: req.user._id,
            });
        } else {
            // Historical/future dates must never generate a new plan.
            plan = await DailyPlan.findOne({
                user: req.user._id,
                planDate: requestedDate,
            });
        }

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: "No saved daily plan exists for the selected date.",
            });
        }

        const task = plan.tasks.find(
            (item) => String(item._id) === taskId
        );

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found in the selected day's plan.",
            });
        }

        if (task.status === "completed") {
            return res.status(200).json({
                success: true,
                task,
                alreadyCompleted: true,
            });
        }

        // A revision needs an actual learning outcome.
        if (
            task.type === "revision" &&
            !VALID_QUALITIES.includes(quality)
        ) {
            return res.status(400).json({
                success: false,
                requiresOutcome: true,
                message:
                    "Choose Easy, Medium, Hard, or Forgot for this revision.",
                validQualities: VALID_QUALITIES,
            });
        }

        if (task.type === "revision") {
            if (!task.problem) {
                return res.status(409).json({
                    success: false,
                    message: "Revision task has no linked problem.",
                });
            }

            // Deterministic key makes retries safe.
            // A different outcome for the same task is rejected.
            const idempotencyKey =
                `daily-plan:${plan._id}:${task._id}`;

            await recordRevision({
                userId: req.user._id,
                problemId: task.problem,
                quality,
                idempotencyKey,
            });
        } else if (task.type === "new") {
            // Don't turn an already existing problem into another revision.
            let problem = await Problem.findOne({
                user: req.user._id,
                problemNumber: task.problemNumber,
            });

            if (!problem) {
                const mapping = await CompanyQuestionMapping.findOne({
                    problemNumber: task.problemNumber,
                }).lean();

                const today = new Date();

                problem = await Problem.create({
                    user: req.user._id,
                    title: task.title,
                    problemNumber: task.problemNumber,
                    link: task.link,
                    difficulty: task.difficulty,
                    topic: task.topic || "Uncategorized",
                    companies: mapping?.companies || [],
                    solvedAt: today,
                    lastRevisionDate: today,
                    nextRevisionDate:
                        calculateNextRevisionDate(task.difficulty),
                    revisionCount: 0,
                    repetition: 0,
                    interval: 1,
                    easinessFactor: 2.5,
                    successfulRevisions: 0,
                    failedRevisions: 0,
                });
            }
        } else {
            return res.status(400).json({
                success: false,
                message: "Unsupported daily-plan task type.",
            });
        }

        // Mark the task completed only after its associated operation succeeds.
        const updatedPlan = await DailyPlan.findOneAndUpdate(
            {
                _id: plan._id,
                user: req.user._id,
                tasks: {
                    $elemMatch: {
                        _id: task._id,
                        status: "pending",
                    },
                },
            },
            {
                $set: {
                    "tasks.$.status": "completed",
                    "tasks.$.completedAt": new Date(),
                },
            },
            {
                new: true,
                runValidators: true,
            }
        ).lean();

        if (!updatedPlan) {
            const latestPlan = await DailyPlan.findOne({
                _id: plan._id,
                user: req.user._id,
            }).lean();

            const latestTask = latestPlan?.tasks.find(
                (item) => String(item._id) === taskId
            );

            if (latestTask?.status === "completed") {
                return res.status(200).json({
                    success: true,
                    task: latestTask,
                    alreadyCompleted: true,
                });
            }

            return res.status(409).json({
                success: false,
                message: "Task could not be completed. Please retry.",
            });
        }

        const completedTask = updatedPlan.tasks.find(
            (item) => String(item._id) === taskId
        );

        return res.status(200).json({
            success: true,
            task: completedTask,
            alreadyCompleted: false,
        });
    } catch (error) {
        console.error("Failed to complete daily-plan task:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message:
                error.statusCode && error.statusCode < 500
                    ? error.message
                    : "Unable to complete daily-plan task.",
        });
    }
}