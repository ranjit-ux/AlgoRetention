import express from "express";

import {
    getDailyPlan,
    getDailyPlanActivity,
    completeDailyPlanTask,
} from "../controllers/dailyPlan.controller.js";

import authMiddleware from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/", authMiddleware, getDailyPlan);

router.get("/activity", authMiddleware, getDailyPlanActivity);

router.patch(
    "/tasks/:taskId/complete",
    authMiddleware,
    completeDailyPlanTask
);

export default router;