import express from "express";
import authMiddleware from "../middleware/auth.middleware.js";
import { getCatalogQuestion } from "../controllers/catalog.controller.js";

const router = express.Router();

router.use(authMiddleware);
router.get("/questions/:problemNumber", getCatalogQuestion);

export default router;
