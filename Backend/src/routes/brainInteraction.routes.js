import { Router } from "express";
import { postBrainInteraction, getBrainBehavior } from "../controllers/brainInteraction.controller.js";
import authMiddleware from "../middleware/auth.middleware.js";

const router = Router();
router.use(authMiddleware);
router.post("/interactions", postBrainInteraction);
router.get("/behavior", getBrainBehavior);
export default router;
