import UserModel from "../models/user.models.js";   
import crypto from "crypto";
import jwt from "jsonwebtoken";
import * as config from "../config/config.js";
import SessionModel from "../models/session.models.js"; 
import { sendEmail } from "../utils/email.utils.js";


 export async function registerController(req, res) {   
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
        return res.status(400).json({ message: "Username, email and password are required" });
    }

    const isAlreadyregistered = await UserModel.findOne({ $or: [{ username }, { email }] });
    if (isAlreadyregistered) {
        return res.status(400).json({ message: "User already registered" });
    }   

    const hashedPassword = crypto.createHash("sha256").update(password).digest("hex");
    
    // Generate 6 digit OTP
    const verifyOtp = Math.floor(100000 + Math.random() * 900000).toString();
    const verifyOtpExpireAt = Date.now() + 15 * 60 * 1000; // 15 mins
    
    const user = await UserModel.create({ 
        username, 
        email, 
        password: hashedPassword,
        verifyOtp,
        verifyOtpExpireAt
    });

    // Send email asynchronously
    sendEmail(user.email, "Verify Your Email", `Your verification OTP is: ${verifyOtp}\nIt will expire in 15 minutes.`).catch(console.error);

    const refreshToken = jwt.sign({ id: user._id }, config.JWT_SECRET, { expiresIn: "7d" });
    const session = await SessionModel.create({ userId: user._id, refreshToken, ip: req.ip, userAgent: req.headers["user-agent"] || "unknown" });      
    const accessToken = jwt.sign({ id: user._id, sessionId: session._id }, config.JWT_SECRET, { expiresIn: "1d" });
    // res.cookie("accessToken", accessToken, {
    //     httpOnly: true,
    //     secure: true,
    //     sameSite: "strict",
    //     maxAge: 24 * 60 * 60 * 1000
    // });
       res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: false,  // Ab Postman HTTP par isko freely allow karega
        maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.status(201).json({
        message: "User registered successfully",
        user: {
            username: user.username,
            email: user.email
        },
        accessToken,
        refreshToken
    }); 

}       

export async function loginController(req, res) {
    const { username, email, password } = req.body;
    
    if (!username && !email) {
        return res.status(400).json({ message: "Username or email is required" });
    }

    if (!password) {
        return res.status(400).json({ message: "Password is required" });
    }

    const user = await UserModel.findOne({ $or: [{ username }, { email }] });
    if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
    }

    const hashedPassword = crypto.createHash("sha256").update(password).digest("hex");
    if (user.password !== hashedPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
    }

    if (!user.isEmailVerified) {
        return res.status(403).json({ message: "Please verify your email before logging in." });
    }

    const refreshToken = jwt.sign({ id: user._id }, config.JWT_SECRET, { expiresIn: "7d" });
    const session = await SessionModel.create({ userId: user._id, refreshToken, ip: req.ip, userAgent: req.headers["user-agent"] || "unknown" });      
    const accessToken = jwt.sign({ id: user._id, sessionId: session._id }, config.JWT_SECRET, { expiresIn: "1d" });
    
    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: false,  // Ab Postman HTTP par isko freely allow karega
        maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.status(200).json({
        message: "User logged in successfully",
        user: {
            username: user.username,
            email: user.email
        },
        accessToken,
        refreshToken
    }); 
}

export async function getmeController(req, res) {
    const token = req.headers.authorization.split(" ")[1];
       
    if(!token){
        return res.status(401).json({ message: "Token not found" });
    }
    try {
        const decodedToken = jwt.verify(token, config.JWT_SECRET);
        const user = await UserModel.findById(decodedToken.id);
        return res.status(200).json({ 
            message: "User found successfully",
            user: {
                username: user.username,
                email: user.email
            } 
        });
    } catch(err) {
        return res.status(401).json({ message: "Invalid token" });
    }
}  

export async function refreshTokenController(req, res) {
    const refreshToken = req.cookies.refreshToken;
    if(!refreshToken){
        return res.status(401).json({ message: "Refresh token not found" });
    }
    try {
        const decodedToken = jwt.verify(refreshToken, config.JWT_SECRET);
        const accessToken = jwt.sign({ id: decodedToken.id }, config.JWT_SECRET, { expiresIn: "1d" });
        const newRefreshToken = jwt.sign({ id: decodedToken.id }, config.JWT_SECRET, { expiresIn: "7d" });
        res.cookie("refreshToken", newRefreshToken, {
            httpOnly: true,
            secure: false,  // Ab Postman HTTP par isko freely allow karega
            maxAge: 7 * 24 * 60 * 60 * 1000
        }); 

        res.cookie("accessToken", accessToken, {
            httpOnly: true,
            secure: false,  // Ab Postman HTTP par isko freely allow karega
            maxAge: 24 * 60 * 60 * 1000
        }); 
        return res.status(200).json({ 
            message: "Token refreshed successfully",
            accessToken 
        });
    } catch(err) {
        return res.status(401).json({ message: "Invalid or expired refresh token" });
    }
}   

export async function logoutController(req, res) {
    const refreshToken = req.cookies.refreshToken;
    if(!refreshToken){
        return res.status(401).json({ message: "Refresh token not found" });
    }
    try {
        const session = await SessionModel.findOne({ refreshToken, revoked: false });
        if(!session){
            return res.status(401).json({ message: "Invalid or expired refresh token" });
        }
        session.revoked = true;
        await session.save();
        res.clearCookie("refreshToken");
        res.clearCookie("accessToken");
        return res.status(200).json({ message: "User logged out successfully" });
    } catch(err) {
        return res.status(401).json({ message: "Invalid or expired refresh token" });
    }
}

export async function logoutAllController(req, res) {
    const refreshToken = req.cookies.refreshToken;
    if(!refreshToken){
        return res.status(401).json({ message: "Refresh token not found" });
    }
    try {
        const decodedToken = jwt.verify(refreshToken, config.JWT_SECRET);   
        const session = await SessionModel.findOne({ userId: decodedToken.id, revoked: false });
        if(!session){
            return res.status(401).json({ message: "Invalid or expired refresh token" });
        }
        session.revoked = true;
        await session.save();
        res.clearCookie("refreshToken");
        res.clearCookie("accessToken");
        return res.status(200).json({ message: "User logged out successfully" });
    } catch(err) {
        return res.status(401).json({ message: "Invalid or expired refresh token" });
    }
}   

export async function verifyEmailController(req, res) {
    try {
        const { email, otp } = req.body;
        if (!email || !otp) {
            return res.status(400).json({ message: "Email and OTP are required" });
        }

        const user = await UserModel.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        if (user.isEmailVerified) {
            return res.status(400).json({ message: "Email is already verified" });
        }

        if (user.verifyOtp !== otp || user.verifyOtpExpireAt < Date.now()) {
            return res.status(400).json({ message: "Invalid or expired OTP" });
        }

        user.isEmailVerified = true;
        user.verifyOtp = "";
        user.verifyOtpExpireAt = 0;
        await user.save();

        return res.status(200).json({ message: "Email verified successfully" });
    } catch (err) {
        return res.status(500).json({ message: "Server error during verification" });
    }
}

export async function resendOtpController(req, res) {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({ message: "Email is required" });
        }

        const user = await UserModel.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        if (user.isEmailVerified) {
            return res.status(400).json({ message: "Email is already verified" });
        }

        // Generate new OTP
        const verifyOtp = Math.floor(100000 + Math.random() * 900000).toString();
        const verifyOtpExpireAt = Date.now() + 15 * 60 * 1000;

        user.verifyOtp = verifyOtp;
        user.verifyOtpExpireAt = verifyOtpExpireAt;
        await user.save();

        // Send email
        sendEmail(user.email, "Your new verification OTP", `Your verification OTP is: ${verifyOtp}\nIt will expire in 15 minutes.`).catch(console.error);

        return res.status(200).json({ message: "A new OTP has been sent to your email" });
    } catch (err) {
        return res.status(500).json({ message: "Server error while resending OTP" });
    }
}
