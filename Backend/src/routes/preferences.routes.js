import express from "express";

import authMiddleware from "../middleware/auth.middleware.js";
import {
    getTargetCompanies,
    updateTargetCompanies,
} from "../controllers/preferences.controller.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/companies", getTargetCompanies);
router.put("/companies", updateTargetCompanies);

export default router;