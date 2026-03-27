import { Router } from "express";
import { registerController, loginController, getmeController, refreshTokenController, logoutController, logoutAllController, verifyEmailController, resendOtpController } from "../controllers/auth.controller.js";

const authrouter = Router();    

/*
Route: POST /api/auth/register
Description: Register a new user
*/
authrouter.post("/register", registerController);

/**
 * post api/auth/login
 * description: login user
 */
authrouter.post("/login", loginController); 

/**
 * Route: POST /api/auth/verify-email
 * Description: Verify user email using OTP
 */
authrouter.post("/verify-email", verifyEmailController);

/**
 * Route: POST /api/auth/resend-otp
 * Description: Resend OTP for email verification
 */
authrouter.post("/resend-otp", resendOtpController);

/**
 * Route: GET /api/auth/me
 * Description: Get current user
 */
authrouter.get("/get-me", getmeController);

/**get  /api/auth/refresh-token
 * Description: Refresh token
 */
authrouter.get("/refresh-token", refreshTokenController);


/**
 * Route: get /api/auth/logout
 * Description: Logout user
 */
authrouter.get("/logout",logoutController);

/**
 * route:get/api/auth/logout-all
 */

authrouter.get("/logout-all", logoutAllController); 

export default authrouter;