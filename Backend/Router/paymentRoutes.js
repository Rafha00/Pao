import express, { Router } from "express";
import rateLimit from "express-rate-limit";
import { stripeWebhook } from "../Controller/paymentController.js";

// ต้อง mount ก่อน app.use(express.json()) เพราะการตรวจลายเซ็น Stripe ต้องใช้เนื้อหาดิบ
export const webhookRoutes = Router();
webhookRoutes.post(
    "/",
    rateLimit({ windowMs: 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }),
    express.raw({ type: "application/json", limit: "1mb" }),
    stripeWebhook
);