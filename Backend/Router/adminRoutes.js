import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticate } from "../middleware/authenticate.js";
import { requireBackoffice, requirePermission } from "../middleware/requireAdmin.js";
import multer from "multer";
import * as c from "../Controller/adminController.js";
import * as p from "../Controller/productAdminController.js";
import * as o from "../Controller/orderAdminController.js";

const router = Router();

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

// ประวัติการกระทำ: แอดมิน + ผู้จัดการ
router.get("/audit", requirePermission("audit.view"), c.listAudit);

// ---------- สินค้า ----------
const uploader = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } }).single("image");
const uploadImage = (req, res, next) =>
    uploader(req, res, (err) =>
        err
            ? res.status(400).json({ success: false, message: err.code === "LIMIT_FILE_SIZE" ? "ไฟล์ใหญ่เกิน 5 MB" : "อัปโหลดไม่สำเร็จ" })
            : next()
    );

const viewProducts = requirePermission("products.view");
const editProducts = requirePermission("products.edit");
router.get("/categories", viewProducts, p.listCategories);
router.get("/products", viewProducts, p.listProducts);
router.get("/products/:id", viewProducts, p.getProduct);
router.post("/products", editProducts, p.createProduct);
router.patch("/products/:id", editProducts, p.updateProduct);
router.post("/products/:id/images", editProducts, uploadImage, p.addImage);
router.patch("/products/:id/images/:imageId/primary", editProducts, p.setPrimaryImage);
router.delete("/products/:id/images/:imageId", editProducts, p.deleteImage);

// ---------- ออเดอร์ ----------
router.get("/orders", requirePermission("orders.view"), o.listOrders);
router.get("/orders/:id", requirePermission("orders.view"), o.getOrder);
router.post("/orders/:id/confirm", requirePermission("orders.update"), o.confirmOrder);
router.post("/orders/:id/ship", requirePermission("orders.update"), o.shipOrder);
router.post("/orders/:id/cancel", requirePermission("orders.cancel"), o.cancelOrder);

export default router;