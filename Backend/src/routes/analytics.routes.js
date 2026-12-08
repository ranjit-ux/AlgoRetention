
import express from "express";
import authMiddleware from "../middleware/auth.middleware.js";
import { getAnalytics } from "../controllers/analytics.controller.js";

const router = express.Router();

// Every Analytics endpoint requires authentication.
router.use(authMiddleware);

router.get("/", getAnalytics);

export default router;
