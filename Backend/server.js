import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";

import authRoutes from "./Router/authRoutes.js";
import userRoutes from "./Router/userRoutes.js";
import mfaRoutes from "./Router/mfaRoutes.js"
import adminRoutes from "./Router/adminRoutes.js";
import productRoutes from "./Router/productRoutes.js";

import { cartRoutes, addressRoutes, orderRoutes } from "./Router/customerRoutes.js";

dotenv.config();

const app = express();

// Middleware
app.use(cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(cookieParser()), app.set("trust proxy", 1)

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

// Start Server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});