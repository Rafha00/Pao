import rateLimit from "express-rate-limit";

// นับครั้งที่ login ผิดตาม "อีเมลที่พิมพ์มา" ไม่ว่ามีบัญชีจริงหรือไม่
// ทุกอีเมลจึงได้พฤติกรรมเดียวกัน (แจ้งเหลืออีก N ครั้ง / ถูกล็อก) โดยไม่เปิดเผยว่าอีเมลไหนมีบัญชี
export const emailKey = (req) => {
    const e = req.body?.email;
    return typeof e === "string" && e ? e.trim().toLowerCase().slice(0, 254) : "invalid";
};

export const loginFailLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // ให้ตรงกับ LOCK_TIME_MINUTES (ค่าเริ่มต้น 15)
    limit: () => Number(process.env.MAX_LOGIN_ATTEMPTS) || 5,
    keyGenerator: emailKey,
    skipSuccessfulRequests: true, // นับเฉพาะครั้งที่ไม่สำเร็จ
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        const reset = req.rateLimit?.resetTime ? req.rateLimit.resetTime.getTime() : Date.now() + 15 * 60 * 1000;
        res.status(429).json({
            success: false,
            code: "LOCKED",
            message: "ลองหลายครั้งเกินไป กรุณารอสักครู่",
            retry_after_seconds: Math.max(1, Math.ceil((reset - Date.now()) / 1000)),
            max_attempts: Number(process.env.MAX_LOGIN_ATTEMPTS) || 5,
            lock_minutes: Number(process.env.LOCK_TIME_MINUTES) || 15,
        });
    },
});