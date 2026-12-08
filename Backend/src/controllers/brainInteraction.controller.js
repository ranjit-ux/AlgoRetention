import { BrainInteractionError, getBehaviorSignals, recordBrainInteraction } from "../brain/services/brainInteraction.service.js";

export async function postBrainInteraction(req, res) {
    try {
        const result = await recordBrainInteraction({ userId: req.user._id, payload: req.body });
        return res.status(200).json({ success: true, ...result });
    } catch (error) {
        const status = error instanceof BrainInteractionError ? error.statusCode : 500;
        return res.status(status).json({ success: false, message: status === 500 ? "Unable to record Brain interaction." : error.message });
    }
}

export async function getBrainBehavior(req, res) {
    try {
        const behavior = await getBehaviorSignals({ userId: req.user._id });
        return res.status(200).json({ success: true, behavior });
    } catch (error) {
        const status = error instanceof BrainInteractionError ? error.statusCode : 500;
        return res.status(status).json({ success: false, message: status === 500 ? "Unable to load Brain behavior." : error.message });
    }
}
