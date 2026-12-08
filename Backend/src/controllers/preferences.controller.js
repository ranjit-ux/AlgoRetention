import User from "../models/User.js";

const MAX_TARGET_COMPANIES = 20;

function normalizeCompanies(input) {
    if (!Array.isArray(input)) {
        return {
            error: "targetCompanies must be an array of company names.",
        };
    }

    if (input.length > MAX_TARGET_COMPANIES) {
        return {
            error: `You can select at most ${MAX_TARGET_COMPANIES} target companies.`,
        };
    }

    const normalized = [];
    const seen = new Set();

    for (const value of input) {
        if (
            typeof value !== "string" ||
            value.trim().length === 0
        ) {
            return {
                error: "Every target company must be a non-empty string.",
            };
        }

        const company = value.trim().replace(/\s+/g, " ");
        const key = company.toLowerCase();

        if (company.length > 100) {
            return {
                error: "Company names cannot exceed 100 characters.",
            };
        }

        if (!seen.has(key)) {
            seen.add(key);
            normalized.push(company);
        }
    }

    return { companies: normalized };
}

/**
 * GET /api/preferences/companies
 * Return the authenticated user's target companies.
 */
export async function getTargetCompanies(req, res) {
    return res.status(200).json({
        success: true,
        targetCompanies: req.user.targetCompanies ?? [],
    });
}

/**
 * PUT /api/preferences/companies
 * Replace the authenticated user's target companies.
 */
export async function updateTargetCompanies(req, res) {
    try {
        const result = normalizeCompanies(req.body?.targetCompanies);

        if (result.error) {
            return res.status(400).json({
                success: false,
                message: result.error,
            });
        }

        const user = await User.findByIdAndUpdate(
            req.user._id,
            {
                $set: {
                    targetCompanies: result.companies,
                },
            },
            {
                new: true,
                runValidators: true,
            }
        ).select("_id targetCompanies");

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
        console.error("Failed to update target companies:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update target companies.",
        });
    }
}