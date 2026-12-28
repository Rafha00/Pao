import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import helmet from "helmet";

import authRoutes from "./Router/authRoutes.js";
import userRoutes from "./Router/userRoutes.js";
import mfaRoutes from "./Router/mfaRoutes.js"
import adminRoutes from "./Router/adminRoutes.js";
import productRoutes from "./Router/productRoutes.js";

import { cartRoutes, addressRoutes, orderRoutes } from "./Router/customerRoutes.js";

import { webhookRoutes } from "./Router/paymentRoutes.js";
import { startOrderSweeper } from "./utils/orderSweeper.js";

dotenv.config();

const app = express();

if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);

app.use(helmet()); // security headers พื้นฐาน (ซ่อน x-powered-by ด้วย)


// โดเมนหน้าเว็บที่อนุญาต คั่นหลายค่าด้วยจุลภาค เช่น https://shop.example.com,https://www.example.com
const origins = (process.env.CORS_ORIGIN || process.env.FRONTEND_URL || "http://localhost:5173").split(",").map((s) => s.trim()).filter(Boolean);
// Middleware
app.use(cors({
    origin: origins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    credentials: true,
}));
app.use("/api/payments/webhook", webhookRoutes);

app.use(express.json({limit: "100kb"})); // เพิ่ม limit สำหรับ payload ขนาดใหญ่ (เช่น webhook จาก payment gateway)
app.use(express.urlencoded({ extended: true , limit: "100kb"}));

app.use(cookieParser()), app.set("trust proxy", 1)

app.use("/api/auth" , (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/auth/mfa", mfaRoutes)
app.use("/api/admin", adminRoutes);
app.use("/api/admin/products", adminRoutes);
app.use("/api/products", productRoutes);

app.use("/api/cart", cartRoutes);
app.use("/api/addresses", addressRoutes);
app.use("/api/orders", orderRoutes);


// Home
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Salapao Backend API is running"
    });
});

// 404
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API Not Found"
    });
});


// ข้อผิดพลาดที่ไม่ได้ดักไว้ (เช่น JSON พังหรือใหญ่เกิน): ตอบข้อความกลาง ๆ ไม่เปิดเผย stack trace
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    const status = err.type === "entity.too.large" ? 413 : err.type === "entity.parse.failed" ? 400 : 500;
    if (status === 500) console.error("Unhandled error:", err.message);
    res.status(status).json({ success: false, message: status === 500 ? "เกิดข้อผิดพลาดภายในระบบ" : "ข้อมูลที่ส่งมาไม่ถูกต้อง" });
});

process.on("unhandledRejection", (reason) => console.error("Unhandled rejection:", reason?.message || reason));


// Start Server
const PORT = process.env.PORT;

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
    startOrderSweeper(); // ตรวจออเดอร์ที่ค้าง "รอชำระเงิน" เกินเวลา ทุก 5 นาที
});