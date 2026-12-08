import express from "express";
import {
    getTargetCompanies,
    updateTargetCompanies,
} from "../controllers/targetCompanies.controller.js";

import authMiddleware from "../middleware/auth.middleware.js";
import {
    getNextActionRecommendation,
} from "../controllers/brain.controller.js";

const router = express.Router();

// Every Brain endpoint requires authentication.
router.use(authMiddleware);

router.get("/next-action", getNextActionRecommendation);

router.get("/target-companies", getTargetCompanies);

router.put("/target-companies", updateTargetCompanies);

export default router;