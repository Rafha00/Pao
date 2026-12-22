import supabase from "../config/supabase.js";
import { shippingConfig } from "../utils/shipping.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// เปิดเผยเฉพาะฟิลด์ที่ลูกค้าควรเห็น (ไม่มี confirmed_by / shipped_by / cancelled_by ซึ่งเป็นรหัสพนักงาน)
const LIST_COLS = "id, order_no, status, subtotal, discount_amount, shipping_fee, total, carrier, tracking_no, created_at";
const DETAIL_COLS =
    LIST_COLS + ", ship_recipient, ship_phone, ship_address, ship_subdistrict, ship_district, ship_province, ship_postal_code, cancel_reason, shipped_at, cancelled_at";

const fail = (res, tag, e) => {
    console.error(tag, e.message);
    return res.status(500).json({ success: false, message: "เกิดข้อผิดพลาด กรุณาลองใหม่ภายหลัง" });
};
const clampInt = (v, min, max, d) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
};

export const checkout = async (req, res) => {
    try {
        const { address_id } = req.body || {};
        if (typeof address_id !== "string" || !UUID_RE.test(address_id))
            return res.status(400).json({ success: false, message: "กรุณาเลือกที่อยู่จัดส่ง" });

        const { base, freeFrom } = shippingConfig();
        const { data: orderId, error } = await supabase.rpc("create_order_from_cart", {
            p_user: req.user.id, p_address: address_id, p_base_fee: base, p_free_from: freeFrom,
        });

        if (error) {
            const msg = error.message || "";
            const name = msg.includes(":") ? msg.slice(msg.indexOf(":") + 1).trim() : "";
            if (msg.startsWith("EMPTY_CART")) return res.status(409).json({ success: false, code: "EMPTY_CART", message: "ตะกร้าว่างเปล่า" });
            if (msg.startsWith("ADDRESS_NOT_FOUND")) return res.status(400).json({ success: false, message: "ไม่พบที่อยู่จัดส่งที่เลือก" });
            if (msg.startsWith("OUT_OF_STOCK")) return res.status(409).json({ success: false, code: "OUT_OF_STOCK", message: `สินค้า "${name}" มีไม่พอ กรุณาปรับจำนวนในตะกร้า` });
            if (msg.startsWith("PRODUCT_UNAVAILABLE")) return res.status(409).json({ success: false, code: "PRODUCT_UNAVAILABLE", message: `สินค้า "${name}" ไม่พร้อมจำหน่าย กรุณานำออกจากตะกร้า` });
            throw error;
        }

        const { data: order, error: oErr } = await supabase
            .from("orders").select(LIST_COLS).eq("id", orderId).eq("user_id", req.user.id).single();
        if (oErr) throw oErr;
        res.status(201).json({ success: true, order });
    } catch (e) {
        fail(res, "order.checkout", e);
    }
};

export const listOrders = async (req, res) => {
    try {
        const page = clampInt(req.query.page, 1, 10000, 1);
        const size = clampInt(req.query.pageSize, 5, 30, 10);
        const from = (page - 1) * size;
        const { data, count, error } = await supabase
            .from("orders").select(LIST_COLS, { count: "exact" }).eq("user_id", req.user.id)
            .order("created_at", { ascending: false }).range(from, from + size - 1);
        if (error) throw error;
        res.json({ orders: data, total: count ?? 0, page, pageSize: size });
    } catch (e) {
        fail(res, "order.list", e);
    }
};

export const getOrder = async (req, res) => {
    try {
        const { id } = req.params;
        const notFound = () => res.status(404).json({ success: false, message: "ไม่พบคำสั่งซื้อ" });
        if (!UUID_RE.test(id)) return notFound();

        // กรอง user_id ทุกครั้ง: ลูกค้าเห็นได้เฉพาะออเดอร์ของตัวเอง และไม่เปิดเผยว่ามีออเดอร์ของคนอื่นอยู่หรือไม่
        const { data: order, error } = await supabase
            .from("orders").select(DETAIL_COLS).eq("id", id).eq("user_id", req.user.id).maybeSingle();
        if (error) throw error;
        if (!order) return notFound();

        const [items, history, payment] = await Promise.all([
            supabase.from("order_items").select("id, product_id, product_name, unit_price, quantity, line_total").eq("order_id", id),
            supabase.from("order_status_history").select("id, to_status, created_at").eq("order_id", id).order("created_at", { ascending: true }),
            supabase.from("payments").select("status, amount, paid_at").eq("order_id", id).order("created_at", { ascending: false }).limit(1),
        ]);
        for (const r of [items, history, payment]) if (r.error) throw r.error;
        res.json({ order, items: items.data, history: history.data, payment: payment.data?.[0] ?? null });
    } catch (e) {
        fail(res, "order.get", e);
    }
};