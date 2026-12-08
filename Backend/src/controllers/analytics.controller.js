
import {
    getAnalyticsOverview,
    AnalyticsServiceError,
} from "../services/analytics.service.js";

export async function getAnalytics(req, res) {
    try {
        const {
            startDate,
            endDate,
            timezone = "UTC",
        } = req.query;

        // Never accept userId from query parameters.
        // The authenticated user is the only source of identity.
        const result = await getAnalyticsOverview({
            userId: req.user._id,
            startDate,
            endDate,
            timezone,
        });

        return res.status(200).json({
            success: true,
            data: result,
        });
    } catch (error) {
        if (error instanceof AnalyticsServiceError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Failed to fetch analytics:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch analytics right now.",
        });
    }
}
