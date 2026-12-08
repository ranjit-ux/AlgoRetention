import Problem from "../models/Problem.js";
import CompanyQuestionMapping from "../models/CompanyQuestionMapping.js";
import { calculateNextRevisionDate } from "../utils/calculateNextRevisionDate.js";
import QuestionCatalog from "../models/QuestionCatalog.js";

const resolveQuestionTopics = (topicTags = []) => {
    const uniqueTopics = new Map();

    for (const tag of topicTags) {
        const name = String(tag?.name ?? "").trim();

        if (!name) continue;

        const key = name.toLowerCase();

        if (!uniqueTopics.has(key)) {
            uniqueTopics.set(key, name);
        }
    }

    return [...uniqueTopics.values()];
};

export const createProblem = async (req, res) => {
    try {
        const {
            title,
            problemNumber,
            link,
            difficulty,
            topic,
            customTopic,
            notes,
            timeComplexity,
            spaceComplexity,
        } = req.body;

        const catalogQuestion = await QuestionCatalog.findOne({
            problemNumber: Number(problemNumber),
        })
            .select("topicTags")
            .lean();

        const officialTopics = resolveQuestionTopics(
            catalogQuestion?.topicTags ?? []
        );

        const problemTopics = officialTopics.length
            ? officialTopics
            : (topic ? [String(topic).trim()] : []);

        const primaryTopic = problemTopics[0] || topic;


        const existingProblem = await Problem.findOne({
            user: req.user._id,
            problemNumber,
        });

        // Problem already exists => Treat as Re-Solved

        if (existingProblem) {
            const today = new Date();

            existingProblem.lastRevisionDate = today;
            existingProblem.solvedAt = today;

            existingProblem.revisionCount += 1;

            const nextRevisionDate =
                calculateNextRevisionDate(
                    difficulty
                );

            if (problemTopics.length) {
                existingProblem.topics = problemTopics;
                existingProblem.topic = primaryTopic;
            }

            existingProblem.nextRevisionDate =
                nextRevisionDate;

            await existingProblem.save();

            return res.status(200).json({
                success: true,
                message:
                    "Problem re-solved successfully",
                problem: existingProblem,
            });
        }

        // Auto Fetch Companies

        const companyMapping =
            await CompanyQuestionMapping.findOne({
                problemNumber,
            });

        const companies =
            companyMapping?.companies || [];

        // First Time Solve

        const today = new Date();

        const nextRevisionDate =
            calculateNextRevisionDate(
                difficulty
            );

        const problem = await Problem.create({
            user: req.user._id,

            title,
            problemNumber,
            link,

            difficulty,

            topic: primaryTopic,
            topics: problemTopics,
            customTopic,

            notes,

            timeComplexity,
            spaceComplexity,

            companies,

            solvedAt: today,

            lastRevisionDate: today,

            nextRevisionDate,

            revisionCount: 0,

            // SM-2 Initial State

            repetition: 0,

            interval: 1,

            easinessFactor: 2.5,

            successfulRevisions: 0,

            failedRevisions: 0,
        });

        return res.status(201).json({
            success: true,
            problem,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const getProblems = async (req, res) => {
    try {
        const {
            page=1,
            limit=2000,
            search,
            difficulty,
            topic,
            company,
            status,
        } = req.query;

        const query = {
            user: req.user._id,
        };

        //search by title
        if(search){
            query.title = {
                $regex: search,
                $options:"i",
            };
        }

        //difficulty filter
        if (topic) {
            query.$or = [
                { topics: topic },
                { topic },
            ];
        }

        //topic filter
        // if(topic){
        //     query.topic = topic;
        // }

        if(status){
            query.status=status;
        }

        //company filter
        if(company){
            query["companies.company"]=company;
        }

        const totalProblems = await Problem.countDocuments(query);

        const problems = await Problem.find(query)
        .sort({createdAt: -1})
        .skip((page-1)*limit)
        .limit(Number(limit));


        return res.status(200).json({
            success: true,

            pagination: {
                currentPage: Number(page),

                totalPages: Math.ceil(totalProblems/limit),
                totalProblems,
                limit: Number(limit),
            },

            count: problems.length,
            problems,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const getProblemById = async (req,res) => {
    try {
        const problem = await Problem.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!problem) {
            return res.status(404).json({
                success: false,
                message: "Problem not found",
            });
        }

        return res.status(200).json({
            success: true,
            problem,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const updateProblem = async (req,res) => {
    try {
        const problem =
            await Problem.findOneAndUpdate(
                {
                    _id: req.params.id,
                    user: req.user._id,
                },
                req.body,
                {
                    new: true,
                    runValidators: true,
                }
            );

        if (!problem) {
            return res.status(404).json({
                success: false,
                message: "Problem not found",
            });
        }

        return res.status(200).json({
            success: true,
            problem,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const deleteProblem = async (req,res) => {
    try {
        const problem =
            await Problem.findOneAndDelete({
                _id: req.params.id,
                user: req.user._id,
            });

        if (!problem) {
            return res.status(404).json({
                success: false,
                message: "Problem not found",
            });
        }

        return res.status(200).json({
            success: true,
            message:
                "Problem deleted successfully",
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const getProblemFilters = async (req, res) => {
    try {
        const [topicResults, companies] = await Promise.all([
            Problem.aggregate([
                {
                    $match: {
                        user: req.user._id,
                    },
                },
                {
                    $project: {
                        allTopics: {
                            $setUnion: [
                                { $ifNull: ["$topics", []] },
                                [
                                    {
                                        $ifNull: ["$topic", ""],
                                    },
                                ],
                            ],
                        },
                    },
                },
                {
                    $unwind: "$allTopics",
                },
                {
                    $match: {
                        allTopics: {
                            $nin: ["", null],
                        },
                    },
                },
                {
                    $group: {
                        _id: {
                            $toLower: "$allTopics",
                        },
                        topic: {
                            $first: "$allTopics",
                        },
                    },
                },
                {
                    $sort: {
                        topic: 1,
                    },
                },
            ]),

            Problem.aggregate([
                {
                    $match: {
                        user: req.user._id,
                    },
                },
                {
                    $unwind: "$companies",
                },
                {
                    $group: {
                        _id: "$companies.company",
                    },
                },
                {
                    $sort: {
                        _id: 1,
                    },
                },
            ]),
        ]);

        const topics = topicResults.map((item) => item.topic);

        return res.status(200).json({
            success: true,
            topics,
            topic: topics,
            companies: companies
                .map((item) => item._id)
                .filter(Boolean),
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const getDueRevisions = async(req,res) => {
    try{
        const today = new Date();

        today.setHours(23,59,59,999);

        const problems = await Problem.find({
            user: req.user._id,
            nextRevisionDate: {
                $lte: today
            }
        }).sort({
            nextRevisionDate: 1
        });

        res.status(200).json({
            success: true,
            count: problems.length,
            problems
        });
    }catch(error){
        res.status(500).json({
            sucess: false,
            message: error.message
        });
    }
};