import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticate } from "../middleware/authenticate.js";
import * as cart from "../Controller/cartController.js";
import * as addr from "../Controller/addressController.js";
import * as order from "../Controller/orderController.js";
import * as payment from "../Controller/paymentController.js";

const limiter = (limit) =>
    rateLimit({ windowMs: 60 * 1000, limit, standardHeaders: true, legacyHeaders: false, message: { success: false, message: "คำขอถี่เกินไป กรุณารอสักครู่" } });

const noStore = (req, res, next) => { res.set("Cache-Control", "no-store"); next(); };
// กัน CSRF เพิ่มอีกชั้นสำหรับทุกคำสั่งที่เปลี่ยนข้อมูล
const xhr = (req, res, next) =>
    req.method === "GET" || req.get("x-requested-with") === "XMLHttpRequest" ? next() : res.status(403).json({ message: "forbidden" });

const make = (limit) => {
    const r = Router();
    r.use(noStore, limiter(limit), authenticate, xhr);
    return r;
};

export const cartRoutes = make(120);
cartRoutes.get("/", cart.getCart);
cartRoutes.post("/items", cart.addItem);
cartRoutes.patch("/items/:productId", cart.setQuantity);
cartRoutes.delete("/items/:productId", cart.removeItem);

export const addressRoutes = make(60);
addressRoutes.get("/", addr.listAddresses);
addressRoutes.post("/", addr.createAddress);
addressRoutes.patch("/:id", addr.updateAddress);
addressRoutes.delete("/:id", addr.deleteAddress);

export const orderRoutes = make(60);
orderRoutes.post("/checkout", limiter(10), order.checkout);
orderRoutes.get("/", order.listOrders);
orderRoutes.get("/:id", order.getOrder);
orderRoutes.post("/:id/pay", limiter(10), payment.pay);
orderRoutes.post("/:id/cancel", limiter(20), payment.cancelMyOrder);