import supabase from "../config/supabase.js";
import { getStripe } from "../utils/stripe.js";
import { notifyOrder } from "../utils/orderMail.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PAY_WINDOW_MIN = 31; // Stripe กำหนดให้ session อยู่ได้อย่างน้อย 30 นาที
const toSatang = (n) => Math.round(Number(n) * 100);
const frontUrl = () => (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");

const fail = (res, tag, e) => {
    console.error(tag, e.message);
    return res.status(500).json({ success: false, message: "เกิดข้อผิดพลาด กรุณาลองใหม่ภายหลัง" });
};
const notReady = (res) => res.status(503).json({ success: false, message: "ระบบชำระเงินยังไม่พร้อมใช้งาน" });

const findMyOrder = async (id, userId) => {
    const { data, error } = await supabase
        .from("orders").select("id, order_no, status, total, discount_amount, shipping_fee").eq("id", id).eq("user_id", userId).maybeSingle();
    if (error) throw error;
    return data;
};

/* ---------------- ลูกค้า: ชำระเงิน / ยกเลิก ---------------- */
export const pay = async (req, res) => {
    let session = null;
    const stripe = getStripe();
    try {
        if (!stripe) return notReady(res);
        const { id } = req.params;
        if (!UUID_RE.test(id)) return res.status(404).json({ success: false, message: "ไม่พบคำสั่งซื้อ" });

        const order = await findMyOrder(id, req.user.id);
        if (!order) return res.status(404).json({ success: false, message: "ไม่พบคำสั่งซื้อ" });
        if (order.status !== "pending_payment")
            return res.status(409).json({ success: false, message: "คำสั่งซื้อนี้ไม่อยู่ในสถานะรอชำระเงิน" });
        if (Number(order.discount_amount) > 0)
            return res.status(409).json({ success: false, message: "ยังไม่รองรับการชำระคำสั่งซื้อที่มีส่วนลด" });

        // ใช้ session เดิมถ้ายังเปิดอยู่ (กดชำระซ้ำไม่สร้างหลายใบ)
        const { data: pend, error: pErr } = await supabase
            .from("payments").select("stripe_session_id").eq("order_id", id).eq("status", "pending").order("created_at", { ascending: false }).limit(1);
        if (pErr) throw pErr;
        if (pend?.[0]?.stripe_session_id) {
            try {
                const old = await stripe.checkout.sessions.retrieve(pend[0].stripe_session_id);
                if (old.status === "open" && old.url) return res.json({ url: old.url });
            } catch { /* session เดิมใช้ไม่ได้ สร้างใหม่ */ }
        }

        // รายการและราคาอ่านจากฐานข้อมูลของเราเอง (order_items) ไม่รับอะไรจากหน้าเว็บ
        const { data: items, error: iErr } = await supabase
            .from("order_items").select("product_name, unit_price, quantity").eq("order_id", id);
        if (iErr) throw iErr;

        const line_items = items.map((it) => ({
            quantity: it.quantity,
            price_data: { currency: "thb", unit_amount: toSatang(it.unit_price), product_data: { name: String(it.product_name).slice(0, 200) } },
        }));
        if (Number(order.shipping_fee) > 0)
            line_items.push({ quantity: 1, price_data: { currency: "thb", unit_amount: toSatang(order.shipping_fee), product_data: { name: "ค่าจัดส่ง" } } });

        const sum = line_items.reduce((n, l) => n + l.price_data.unit_amount * l.quantity, 0);
        if (sum !== toSatang(order.total)) throw new Error(`ยอดรายการไม่ตรงกับยอดคำสั่งซื้อ (${sum} ≠ ${toSatang(order.total)})`);

        session = await stripe.checkout.sessions.create({
            mode: "payment",
            line_items,
            client_reference_id: order.id,
            metadata: { order_id: order.id, order_no: order.order_no },
            expires_at: Math.floor(Date.now() / 1000) + PAY_WINDOW_MIN * 60,
            // หน้าเหล่านี้แค่แสดงผล สถานะจริงมาจาก webhook เท่านั้น
            success_url: `${frontUrl()}/orders/${order.id}?paid=1`,
            cancel_url: `${frontUrl()}/orders/${order.id}?cancelled=1`,
        });

        const ins = await supabase
            .from("payments")
            .insert({ order_id: order.id, stripe_session_id: session.id, amount: order.total, currency: "thb", status: "pending" });
        if (ins.error) throw ins.error;

        res.json({ url: session.url });
    } catch (e) {
        if (session && stripe) await stripe.checkout.sessions.expire(session.id).catch(() => {}); // บันทึกไม่สำเร็จ ปิด session ทิ้ง
        fail(res, "payment.pay", e);
    }
};

export const cancelMyOrder = async (req, res) => {
    try {
        const { id } = req.params;
        if (!UUID_RE.test(id)) return res.status(404).json({ success: false, message: "ไม่พบคำสั่งซื้อ" });
        const order = await findMyOrder(id, req.user.id);
        if (!order) return res.status(404).json({ success: false, message: "ไม่พบคำสั่งซื้อ" });
        if (order.status !== "pending_payment")
            return res.status(409).json({ success: false, message: "ยกเลิกได้เฉพาะคำสั่งซื้อที่ยังไม่ชำระเงิน" });

        // ปิดหน้าชำระเงินที่ยังเปิดอยู่ก่อน กันลูกค้าจ่ายหลังยกเลิก
        const stripe = getStripe();
        if (stripe) {
            const { data: pend, error } = await supabase.from("payments").select("stripe_session_id").eq("order_id", id).eq("status", "pending");
            if (error) throw error;
            for (const p of pend) {
                if (!p.stripe_session_id) continue;
                try {
                    await stripe.checkout.sessions.expire(p.stripe_session_id);
                } catch {
                    const s = await stripe.checkout.sessions.retrieve(p.stripe_session_id).catch(() => null);
                    if (s?.payment_status === "paid")
                        return res.status(409).json({ success: false, message: "คำสั่งซื้อนี้ชำระเงินแล้ว ไม่สามารถยกเลิกได้" });
                }
            }
        }

        const { error } = await supabase.rpc("cancel_order", { p_order: id, p_actor: req.user.id, p_reason: "ลูกค้ายกเลิกคำสั่งซื้อ", p_allow_paid: false });
        if (error) {
            if ((error.message || "").startsWith("CANNOT_CANCEL"))
                return res.status(409).json({ success: false, message: "ไม่สามารถยกเลิกคำสั่งซื้อนี้ได้" });
            throw error;
        }
        await supabase.from("payments").update({ status: "failed" }).eq("order_id", id).eq("status", "pending");
        res.json({ success: true });
    } catch (e) {
        fail(res, "payment.cancel", e);
    }
};

/* ---------------- ประมวลผลเหตุการณ์จาก Stripe ---------------- */
const intentId = (s) => (typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id ?? null);

// ใช้ทั้งใน webhook และตัวตรวจสอบย้อนหลัง (กรณี webhook ตกหล่น)
export async function applyPaidSession(stripe, session) {
    const orderId = session.client_reference_id;
    if (typeof orderId !== "string" || !UUID_RE.test(orderId)) throw new Error("session ไม่มี order id ที่ถูกต้อง");

    const { data: result, error } = await supabase.rpc("mark_order_paid", {
        p_order: orderId, p_session: session.id, p_intent: intentId(session), p_amount_satang: session.amount_total,
    });
    if (error) throw error;

    // ส่งอีเมลเฉพาะครั้งแรกที่เปลี่ยนเป็น paid (webhook ที่ส่งซ้ำจะได้ "already" จึงไม่ส่งซ้ำ)
    if (result === "paid") void notifyOrder(orderId, "paid");

    // จ่ายหลังออเดอร์ถูกยกเลิกไปแล้ว (เช่นหมดเวลา) -> คืนเงินอัตโนมัติ ไม่ปล่อยให้เก็บเงินโดยไม่ได้ของ
    if (result === "cancelled_needs_refund" && intentId(session)) {
        const refund = await stripe.refunds.create({ payment_intent: intentId(session) }, { idempotencyKey: `refund-${session.id}` });
        await supabase
            .from("payments")
            .update({ status: "refunded", stripe_refund_id: refund.id, refunded_at: new Date().toISOString() })
            .eq("order_id", orderId).eq("stripe_session_id", session.id);
        console.warn("คืนเงินอัตโนมัติ: ชำระหลังออเดอร์ถูกยกเลิก", orderId);
    }
}

async function cancelExpired(orderId) {
    const { error } = await supabase.rpc("cancel_order", { p_order: orderId, p_actor: null, p_reason: "หมดเวลาชำระเงิน", p_allow_paid: false });
    // ถ้าออเดอร์ชำระแล้วหรือยกเลิกไปแล้ว ถือว่าไม่ต้องทำอะไร
    if (error && !(error.message || "").startsWith("CANNOT_CANCEL") && !(error.message || "").startsWith("ORDER_NOT_FOUND")) throw error;
}

async function handleEvent(stripe, event) {
    const obj = event.data.object;
    switch (event.type) {
        case "checkout.session.completed":
        case "checkout.session.async_payment_succeeded":
            if (obj.payment_status === "paid") await applyPaidSession(stripe, obj); // วิธีจ่ายที่ยืนยันช้า จะมาอีกครั้งตอนสำเร็จ
            break;

        case "checkout.session.expired":
            await supabase.from("payments").update({ status: "failed" }).eq("stripe_session_id", obj.id).eq("status", "pending");
            if (typeof obj.client_reference_id === "string" && UUID_RE.test(obj.client_reference_id)) await cancelExpired(obj.client_reference_id);
            break;

        case "checkout.session.async_payment_failed":
            await supabase.from("payments").update({ status: "failed" }).eq("stripe_session_id", obj.id).eq("status", "pending");
            break;

        case "charge.refunded": // คืนเงินเต็มจำนวน (เช่นที่ทำจากแดชบอร์ด Stripe)
            if (obj.refunded && typeof obj.payment_intent === "string")
                await supabase
                    .from("payments").update({ status: "refunded", refunded_at: new Date().toISOString() })
                    .eq("stripe_payment_intent_id", obj.payment_intent).eq("status", "succeeded");
            break;

        default:
            break; // เหตุการณ์อื่นไม่ต้องทำอะไร
    }
}

export const stripeWebhook = async (req, res) => {
    const stripe = getStripe();
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!stripe || !secret) return res.status(503).end();

    let event;
    try {
        // ตรวจลายเซ็นจากเนื้อหาดิบ (route นี้ต้องใช้ express.raw และอยู่ก่อน express.json)
        event = stripe.webhooks.constructEvent(req.body, req.headers["stripe-signature"], secret);
    } catch {
        return res.status(400).send("invalid signature");
    }

    try {
        await handleEvent(stripe, event);
        res.json({ received: true });
    } catch (e) {
        console.error("stripe webhook:", event.type, e.message);
        res.status(500).json({ received: false }); // ตอบ 500 เพื่อให้ Stripe ส่งซ้ำ
    }
};