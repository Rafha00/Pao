import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticate } from "../middleware/authenticate.js";
import { loginFailLimiter } from "../middleware/loginLimiter.js";
import { register, login, logout, me, googleLogin } from "../Controller/authController.js";
import { forgotPassword, resetPassword } from "../Controller/passwordController.js";
import { verifyEmail, resendVerification } from "../Controller/emailVerifyController.js";

const router = Router();

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "ลองหลายครั้งเกินไป กรุณารอสักครู่" },
});

const requireXHR = (req, res, next) =>
    req.get("x-requested-with") === "XMLHttpRequest" ? next() : res.status(403).json({ message: "forbidden" });

router.post("/register", authLimiter, requireXHR, register);
router.post("/login", authLimiter, requireXHR, loginFailLimiter, login);
router.post("/logout", requireXHR, logout);
router.get("/me", authenticate, me);

router.post("/google", authLimiter, requireXHR, googleLogin);

const forgotLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "ลองหลายครั้งเกินไป กรุณารอสักครู่" },
});

router.post("/forgot-password", forgotLimiter, requireXHR, forgotPassword);
router.post("/reset-password", authLimiter, requireXHR, resetPassword);
router.post("/verify-email", authLimiter, requireXHR, verifyEmail);
router.post("/resend-verification", forgotLimiter, requireXHR, resendVerification);

export default router;