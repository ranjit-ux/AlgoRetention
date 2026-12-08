import Problem from "../models/Problem.js";
import { updateUserStreak } from "../utils/updateUserStreak.js";

import {recordRevision,RevisionServiceError} from "../services/revision.service.js";

export const reviseProblem = async (req, res) => {
    try {
        const result = await recordRevision({
            userId: req.user._id,
            problemId: req.params.problemId,
            quality: req.body.quality,
            idempotencyKey: req.get("Idempotency-Key"),
        });

        // The review is committed. Streak maintenance is secondary.
        try {
            await updateUserStreak(req.user._id);
        } catch (streakError) {
            console.error(
                "Review saved, but streak update failed:",
                {
                    userId: String(req.user._id),
                    problemId: req.params.problemId,
                    error: streakError.message,
                }
            );
        }

        return res.status(200).json({
            success: true,
            message: "Revision completed successfully",
            revision: result.revision,
            problem: result.problem,
        });
    } catch (error) {
        if (error instanceof RevisionServiceError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Revision request failed:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to record revision",
        });
    }
};



export const getTodayRevisions = async(req,res) => {
    try{
        const today = new Date();

        today.setHours(23,59,59,999);

        console.log("Current User:",req.user._id);
        console.log("Today:",today);

        const problems = await Problem.find({
            user:req.user._id,

            nextRevisionDate:{
                $lte: today,
            },
        }).sort({
            nextRevisionDate:1,
        }).select(
            `
            title
            problemNumber
            difficulty
            topic
            companies
            link
            notes
            timeComplexity
            spaceComplexity
            nextRevisionDate
            lastRevisionDate
            revisionCount
            status
            `
        );
        console.log("Problems Found:", problems.length);
        console.log(problems);
        return res.status(200).json({
            success: true,
            count: problems.length,
            problems,
        });
    }catch(error){
        return res.status(500).json({
            success:false,
            message:error.message,
        });
    }
};