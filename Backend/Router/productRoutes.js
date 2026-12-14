import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as c from "../Controller/productPublicController.js";

const router = Router();

router.use(
    rateLimit({
        windowMs: 60 * 1000,
        limit: 120,
        standardHeaders: true,
        legacyHeaders: false,
        message: { message: "คำขอถี่เกินไป กรุณารอสักครู่" },
    })
);

router.get("/categories", c.listCategories); // ต้องอยู่ก่อน /:id
router.get("/", c.listProducts);
router.get("/:id", c.getProduct);

export default router;