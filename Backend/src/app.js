import "dotenv/config";
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes.js';
import problemRoutes from "./routes/problem.routes.js";
import revisionRoutes from "./routes/revision.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import brainRoutes from "./routes/brain.routes.js";
import catalogRoutes from "./routes/catalog.routes.js";
import preferencesRoutes from "./routes/preferences.routes.js";
import dailyPlanRoutes from "./routes/dailyPlan.routes.js";
import brainInteractionRoutes from "./routes/brainInteraction.routes.js";
import analyticsRoutes from "./routes/analytics.routes.js";

const app = express();

const allowedOrigins = [
  process.env.CLIENT_URL,
  ...(process.env.CLIENT_URLS || "").split(","),
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

app.use(express.json());

app.get("/", (req,res) => {
    res.status(200).json({
        success:true,
        message: "Laddr API Working"
    });
});

app.use("/api/auth",authRoutes);
app.use("/api/problems",problemRoutes);
app.use("/api/revisions",revisionRoutes);
app.use("/api/dashboard",dashboardRoutes);
app.use("/api/brain", brainRoutes);
app.use("/api/brain", brainInteractionRoutes);
app.use("/api/catalog", catalogRoutes);
app.use("/api/preferences", preferencesRoutes);
app.use("/api/daily-plan", dailyPlanRoutes);
app.use("/api/analytics", analyticsRoutes);

export default app;
