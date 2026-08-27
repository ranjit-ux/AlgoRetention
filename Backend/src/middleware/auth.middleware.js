import jwt from "jsonwebtoken";
import User from "../models/User.js";

const authMiddleware = async(req,res,next) => {
    try{
        const authHeader = req.headers.authorization;

        if(!authHeader || !authHeader.startsWith("Bearer ")){
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(token,process.env.JWT_SECRET);

        const user = await User.findById(decoded.userId);

        if(!user){
            return res.status(401).json({
                success:false,
                message:"User not found",
            });
        }

        req.user = user;

        next();
    }catch(error){
        return res.status(401).json({
            success:false,
            message: "Invalid token",
        });
    }
};

export default authMiddleware;


/*
MIDDLEWARE FLOW

Request
 ↓
Authorization Header
 ↓
Verify JWT
 ↓
Fetch User
 ↓
Attach req.user
 ↓
Continue

*/