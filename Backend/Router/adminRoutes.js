import { Router } from "express";
import rateLimit from "express-rate-limit";
import multer from "multer";
import { authenticate } from "../middleware/authenticate.js";
import { requireBackoffice, requirePermission } from "../middleware/requireAdmin.js";
import * as c from "../Controller/adminController.js";
import * as u from "../Controller/productAdminController.js";

const router = Router();

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
});

const limiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "คำขอถี่เกินไป กรุณารอสักครู่" },
});

// ทุก route ต้องเป็นบทบาทหลังบ้านที่ผ่าน MFA และห้าม cache ข้อมูลหลังบ้าน
router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});
router.use(limiter, authenticate, requireBackoffice);

// กัน CSRF เพิ่มอีกชั้นสำหรับทุกคำสั่งที่เปลี่ยนข้อมูล
router.use((req, res, next) =>
    req.method === "GET" || req.get("x-requested-with") === "XMLHttpRequest"
        ? next()
        : res.status(403).json({ message: "forbidden" })
);

// จัดการผู้ใช้: เฉพาะแอดมิน
const usersOnly = requirePermission("users.manage");
router.get("/stats", usersOnly, c.stats);
router.get("/users", usersOnly, c.listUsers);
router.get("/users/:id", usersOnly, c.getUser);
router.patch("/users/:id/role", usersOnly, c.updateRole);
router.patch("/users/:id/status", usersOnly, c.updateStatus);
router.post("/users/:id/unlock", usersOnly, c.unlockUser);

// สินค้า & หมวดหมู่
router.get("/categories", u.listCategories);
router.get("/products", u.listProducts);
router.get("/products/:id", u.getProduct);
router.post("/products", u.createProduct);
router.patch("/products/:id", u.updateProduct);

// รูปภาพสินค้า
router.post("/products/:id/images", upload.single("image"), u.addImage);
router.patch("/products/:id/images/:imageId/primary", u.setPrimaryImage);
router.delete("/products/:id/images/:imageId", u.deleteImage);

// ประวัติการกระทำ: แอดมิน + ผู้จัดการ
router.get("/audit", requirePermission("audit.view"), c.listAudit);

export default router;