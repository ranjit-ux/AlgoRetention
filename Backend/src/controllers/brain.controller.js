import { getNextActionForUser } from "../brain/services/brain.service.js";

/**
 * GET /api/brain/next-action
 *
 * Returns the authenticated user's recommended next learning action.
 */
export async function getNextActionRecommendation(req, res) {
    try {
        const result = await getNextActionForUser({
            userId: req.user._id,
        });

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        if (error instanceof TypeError) {
            console.error("Brain request validation failed:", error.message);

            return res.status(400).json({
                success: false,
                message: "Unable to process the Brain request.",
            });
        }

        console.error("Failed to generate Brain recommendation:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to generate a recommendation right now.",
        });
    }
}