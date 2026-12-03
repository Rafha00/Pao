import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticate } from "../middleware/authenticate.js";
import * as c from "../Controller/mfaController.js";

const router = Router();

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "too many requests" },
});

// กัน CSRF เพิ่มอีกชั้น: ต้องมี header นี้ (frontend ส่งให้แล้ว)
const requireXHR = (req, res, next) =>
    req.get("x-requested-with") === "XMLHttpRequest" ? next() : res.status(403).json({ message: "forbidden" });

router.post("/verify", limiter, requireXHR, c.verify);
router.get("/status", authenticate, c.status);
router.post("/setup", authenticate, limiter, requireXHR, c.setup);
router.post("/enable", authenticate, limiter, requireXHR, c.enable);
router.post("/disable", authenticate, limiter, requireXHR, c.disable);

export default router;