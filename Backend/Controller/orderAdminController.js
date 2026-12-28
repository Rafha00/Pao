import supabase from "../config/supabase.js";
import { logAudit } from "../utils/audit.js";
import { getStripe } from "../utils/Stripe.js";
import { notifyOrder } from "../utils/orderMail.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUSES = ["pending_payment", "paid", "awaiting_shipment", "shipped", "cancelled"];
const LIST_COLS = "id, order_no, status, total, ship_recipient, ship_phone, ship_province, carrier, tracking_no, created_at";
const DETAIL_COLS =
    LIST_COLS + ", user_id, subtotal, discount_amount, shipping_fee, ship_address, ship_subdistrict, ship_district, ship_postal_code, confirmed_at, shipped_at, cancel_reason, cancelled_at";

const bad = (res, message) => res.status(400).json({ success: false, message });
const notFound = (res) => res.status(404).json({ success: false, message: "ไม่พบคำสั่งซื้อ" });
const conflict = (res, message) => res.status(409).json({ success: false, message });
const fail = (res, tag, e) => {
    console.error(tag, e.message);
    return res.status(500).json({ success: false, message: "เกิดข้อผิดพลาด กรุณาลองใหม่ภายหลัง" });
};
const clampInt = (v, min, max, d) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
};

const findOrder = async (id) => {
    const { data, error } = await supabase.from("orders").select("id, order_no, status, total, user_id").eq("id", id).maybeSingle();
    if (error) throw error;
    return data;
};

// แปลงข้อผิดพลาดจากฟังก์ชันฐานข้อมูลเป็นข้อความที่เข้าใจง่าย
const mapRpcError = (res, error) => {
    const m = error?.message || "";
    if (m.startsWith("ORDER_NOT_FOUND")) return notFound(res);
    if (m.startsWith("INVALID_TRANSITION") || m.startsWith("CANNOT_CANCEL"))
        return conflict(res, "สถานะคำสั่งซื้อเปลี่ยนไปแล้ว กรุณารีเฟรชหน้าแล้วลองใหม่");
    if (m.startsWith("TRACKING_REQUIRED")) return bad(res, "กรุณากรอกขนส่งและเลขพัสดุ");
    return null;
};

export const listOrders = async (req, res) => {
    try {
        const page = clampInt(req.query.page, 1, 10000, 1);
        const size = clampInt(req.query.pageSize, 5, 50, 20);
        let q = supabase.from("orders").select(LIST_COLS, { count: "exact" });

        if (STATUSES.includes(req.query.status)) q = q.eq("status", req.query.status);
        const s = typeof req.query.q === "string" ? req.query.q.replace(/[^\p{L}\p{N}\s-]/gu, "").trim().slice(0, 50) : "";
        if (s) q = q.or(`order_no.ilike.%${s}%,ship_recipient.ilike.%${s}%,ship_phone.ilike.%${s}%`);

        const from = (page - 1) * size;
        const [list, ...counts] = await Promise.all([
            q.order("created_at", { ascending: false }).range(from, from + size - 1),
            ...STATUSES.map((st) => supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", st)),
        ]);
        if (list.error) throw list.error;
        for (const c of counts) if (c.error) throw c.error;

        res.json({
            orders: list.data, total: list.count ?? 0, page, pageSize: size,
            counts: Object.fromEntries(STATUSES.map((st, i) => [st, counts[i].count ?? 0])),
        });
    } catch (e) {
        fail(res, "orderAdmin.list", e);
    }
};

export const getOrder = async (req, res) => {
    try {
        const { id } = req.params;
        if (!UUID_RE.test(id)) return notFound(res);
        const { data: order, error } = await supabase.from("orders").select(DETAIL_COLS).eq("id", id).maybeSingle();
        if (error) throw error;
        if (!order) return notFound(res);

        const [items, history, payments, customer] = await Promise.all([
            supabase.from("order_items").select("id, product_name, unit_price, quantity, line_total").eq("order_id", id),
            supabase.from("order_status_history").select("id, from_status, to_status, changed_by, note, created_at").eq("order_id", id).order("created_at", { ascending: true }),
            supabase.from("payments").select("status, amount, paid_at, refunded_at").eq("order_id", id).order("created_at", { ascending: false }).limit(1),
            supabase.from("users").select("id, full_name, email, phone").eq("id", order.user_id).maybeSingle(),
        ]);
        for (const r of [items, history, payments, customer]) if (r.error) throw r.error;

        // แทนรหัสพนักงานในประวัติด้วยชื่อ
        const ids = [...new Set(history.data.map((h) => h.changed_by).filter(Boolean))];
        const names = new Map();
        if (ids.length) {
            const { data: us, error: uErr } = await supabase.from("users").select("id, full_name").in("id", ids);
            if (uErr) throw uErr;
            us.forEach((u) => names.set(u.id, u.full_name));
        }
        res.json({
            order, items: items.data, payment: payments.data?.[0] ?? null, customer: customer.data,
            history: history.data.map(({ changed_by, ...h }) => ({ ...h, actor: changed_by ? names.get(changed_by) ?? "พนักงาน" : "ระบบ" })),
        });
    } catch (e) {
        fail(res, "orderAdmin.get", e);
    }
};

export const confirmOrder = async (req, res) => {
    try {
        const { id } = req.params;
        if (!UUID_RE.test(id)) return notFound(res);
        const order = await findOrder(id);
        if (!order) return notFound(res);

        const { error } = await supabase.rpc("advance_order", { p_order: id, p_actor: req.user.id, p_to: "awaiting_shipment", p_carrier: null, p_tracking: null });
        if (error) return mapRpcError(res, error) || fail(res, "orderAdmin.confirm", error);

        await logAudit(req, "order.confirmed", null, { order_id: id, order_no: order.order_no });
        res.json({ success: true });
    } catch (e) {
        fail(res, "orderAdmin.confirm", e);
    }
};

export const shipOrder = async (req, res) => {
    try {
        const { id } = req.params;
        if (!UUID_RE.test(id)) return notFound(res);
        const carrier = typeof req.body?.carrier === "string" ? req.body.carrier.trim() : "";
        const tracking = typeof req.body?.tracking_no === "string" ? req.body.tracking_no.trim() : "";
        if (carrier.length < 1 || carrier.length > 50) return bad(res, "กรุณากรอกชื่อขนส่ง (ไม่เกิน 50 ตัวอักษร)");
        if (!/^[A-Za-z0-9-]{3,40}$/.test(tracking)) return bad(res, "เลขพัสดุใช้ได้เฉพาะตัวอักษรอังกฤษ ตัวเลข และขีด (3–40 ตัว)");

        const order = await findOrder(id);
        if (!order) return notFound(res);
        const { error } = await supabase.rpc("advance_order", { p_order: id, p_actor: req.user.id, p_to: "shipped", p_carrier: carrier, p_tracking: tracking });
        if (error) return mapRpcError(res, error) || fail(res, "orderAdmin.ship", error);

        await logAudit(req, "order.shipped", null, { order_id: id, order_no: order.order_no, carrier, tracking_no: tracking });
        void notifyOrder(id, "shipped");
        res.json({ success: true });
    } catch (e) {
        fail(res, "orderAdmin.ship", e);
    }
};

export const cancelOrder = async (req, res) => {
    try {
        const { id } = req.params;
        if (!UUID_RE.test(id)) return notFound(res);
        const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
        if (reason.length < 3 || reason.length > 200) return bad(res, "กรุณากรอกเหตุผลการยกเลิก (3–200 ตัวอักษร)");

        const order = await findOrder(id);
        if (!order) return notFound(res);
        if (!["pending_payment", "paid", "awaiting_shipment"].includes(order.status))
            return conflict(res, "ยกเลิกคำสั่งซื้อในสถานะนี้ไม่ได้");

        const stripe = getStripe();
        let refunded = false;

        if (order.status === "pending_payment") {
            // ปิดหน้าชำระเงินที่ยังเปิดอยู่ก่อน กันลูกค้าจ่ายหลังยกเลิก
            if (stripe) {
                const { data: pend, error } = await supabase.from("payments").select("stripe_session_id").eq("order_id", id).eq("status", "pending");
                if (error) throw error;
                for (const p of pend) {
                    if (!p.stripe_session_id) continue;
                    try {
                        await stripe.checkout.sessions.expire(p.stripe_session_id);
                    } catch {
                        const s = await stripe.checkout.sessions.retrieve(p.stripe_session_id).catch(() => null);
                        if (s?.payment_status === "paid") return conflict(res, "ลูกค้าเพิ่งชำระเงินแล้ว กรุณารีเฟรชหน้าแล้วดำเนินการใหม่");
                    }
                }
            }
        } else {
            // ชำระแล้ว: ต้องคืนเงินให้ลูกค้าก่อน จึงจะยกเลิกและคืนสต็อก
            if (!stripe) return res.status(503).json({ success: false, message: "ระบบชำระเงินยังไม่พร้อม จึงคืนเงินไม่ได้" });
            const { data: pays, error } = await supabase
                .from("payments").select("id, stripe_payment_intent_id").eq("order_id", id).eq("status", "succeeded").limit(1);
            if (error) throw error;
            const pay = pays?.[0];
            if (!pay?.stripe_payment_intent_id) return conflict(res, "ไม่พบรายการชำระเงินที่คืนเงินได้ กรุณาตรวจสอบใน Stripe");

            try {
                const refund = await stripe.refunds.create({ payment_intent: pay.stripe_payment_intent_id }, { idempotencyKey: `admin-refund-${id}` });
                await supabase.from("payments").update({ status: "refunded", stripe_refund_id: refund.id, refunded_at: new Date().toISOString() }).eq("id", pay.id);
            } catch (e) {
                if (e?.code !== "charge_already_refunded") {
                    console.error("orderAdmin.refund", e.message);
                    return res.status(502).json({ success: false, message: "คืนเงินผ่าน Stripe ไม่สำเร็จ ยังไม่ได้ยกเลิกคำสั่งซื้อ" });
                }
            }
            refunded = true;
        }

        const { error } = await supabase.rpc("cancel_order", { p_order: id, p_actor: req.user.id, p_reason: reason, p_allow_paid: true });
        if (error) return mapRpcError(res, error) || fail(res, "orderAdmin.cancel", error);
        await supabase.from("payments").update({ status: "failed" }).eq("order_id", id).eq("status", "pending");

        await logAudit(req, "order.cancelled", null, { order_id: id, order_no: order.order_no, reason, refunded });
        void notifyOrder(id, "cancelled", { reason, refunded });
        res.json({ success: true, refunded });
    } catch (e) {
        fail(res, "orderAdmin.cancel", e);
    }
};