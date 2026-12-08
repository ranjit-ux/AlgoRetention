import User from "../models/User.js";

const MAX_TARGET_COMPANIES = 20;

function normalizeCompanies(companies) {
    const uniqueCompanies = new Map();

    for (const company of companies) {
        if (typeof company !== "string") {
            continue;
        }

        const normalized = company.trim();

        if (!normalized) {
            continue;
        }

        const key = normalized.toLowerCase();

        if (!uniqueCompanies.has(key)) {
            uniqueCompanies.set(key, normalized);
        }
    }

    return [...uniqueCompanies.values()];
}

export async function getTargetCompanies(req, res) {
    try {
        return res.status(200).json({
            success: true,
            targetCompanies: req.user.targetCompanies ?? [],
        });
    } catch (error) {
        console.error("Get target companies error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve target companies.",
        });
    }
}

export async function updateTargetCompanies(req, res) {
    try {
        const { targetCompanies } = req.body ?? {};

        if (!Array.isArray(targetCompanies)) {
            return res.status(400).json({
                success: false,
                message: "targetCompanies must be an array of company names.",
            });
        }

        if (
            targetCompanies.some(
                (company) => typeof company !== "string"
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Every target company must be a string.",
            });
        }

        if (targetCompanies.some((company) => !company.trim())) {
            return res.status(400).json({
                success: false,
                message: "Company names cannot be empty.",
            });
        }

        if (targetCompanies.some((company) => company.trim().length > 100)) {
            return res.status(400).json({
                success: false,
                message: "Company names cannot exceed 100 characters.",
            });
        }

        const normalizedCompanies = normalizeCompanies(targetCompanies);

        if (normalizedCompanies.length > MAX_TARGET_COMPANIES) {
            return res.status(400).json({
                success: false,
                message: `You can select at most ${MAX_TARGET_COMPANIES} target companies.`,
            });
        }

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { $set: { targetCompanies: normalizedCompanies } },
            {
                new: true,
                runValidators: true,
            }
        ).select("targetCompanies");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Target companies updated successfully.",
            targetCompanies: user.targetCompanies,
        });
    } catch (error) {
        console.error("Update target companies error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update target companies.",
        });
    }
}
