import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticate } from "../middleware/authenticate.js";
import { requireAdmin } from "../middleware/requireAdmin.js";
import * as c from "../Controller/adminController.js";

const router = Router();

const limiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "คำขอถี่เกินไป กรุณารอสักครู่" },
});

// ทุก route ต้องเป็นแอดมินที่ผ่าน MFA และห้าม cache ข้อมูลหลังบ้าน
router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});
router.use(limiter, authenticate, requireAdmin);

// กัน CSRF เพิ่มอีกชั้นสำหรับทุกคำสั่งที่เปลี่ยนข้อมูล
router.use((req, res, next) =>
    req.method === "GET" || req.get("x-requested-with") === "XMLHttpRequest"
        ? next()
        : res.status(403).json({ message: "forbidden" })
);

router.get("/stats", c.stats);
router.get("/users", c.listUsers);
router.get("/users/:id", c.getUser);
router.patch("/users/:id/role", c.updateRole);
router.patch("/users/:id/status", c.updateStatus);
router.post("/users/:id/unlock", c.unlockUser);
router.get("/audit", c.listAudit);

export default router;