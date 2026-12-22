import supabase from "../config/supabase.js";
import { getStripe } from "./Stripe.js";
import { applyPaidSession } from "../Controller/paymentController.js";

const STALE_MIN = 40; // เกินเวลาชำระ (31 นาที) แล้วยังค้างอยู่
const EVERY_MS = 5 * 60 * 1000;

// ตรวจออเดอร์ที่ค้าง "รอชำระเงิน" เกินเวลา: ถ้าจริง ๆ ชำระแล้ว (webhook ตกหล่น) ให้บันทึกว่าชำระ ไม่เช่นนั้นยกเลิกและคืนสต็อก
async function reconcile(stripe, orderId) {
    const { data: pays, error } = await supabase.from("payments").select("stripe_session_id").eq("order_id", orderId).eq("status", "pending");
    if (error) throw error;

    if (stripe) {
        for (const p of pays) {
            if (!p.stripe_session_id) continue;
            const s = await stripe.checkout.sessions.retrieve(p.stripe_session_id).catch(() => null);
            if (!s) continue;
            if (s.payment_status === "paid") return applyPaidSession(stripe, s);
            if (s.status === "open") await stripe.checkout.sessions.expire(s.id).catch(() => {});
        }
    }

    const { error: cErr } = await supabase.rpc("cancel_order", { p_order: orderId, p_actor: null, p_reason: "หมดเวลาชำระเงิน", p_allow_paid: false });
    if (cErr && !(cErr.message || "").startsWith("CANNOT_CANCEL")) throw cErr;
    await supabase.from("payments").update({ status: "failed" }).eq("order_id", orderId).eq("status", "pending");
}

async function sweep() {
    const cutoff = new Date(Date.now() - STALE_MIN * 60 * 1000).toISOString();
    const { data, error } = await supabase.from("orders").select("id").eq("status", "pending_payment").lt("created_at", cutoff).limit(50);
    if (error) throw error;
    const stripe = getStripe();
    for (const o of data) {
        try { await reconcile(stripe, o.id); } catch (e) { console.error("sweeper order", o.id, e.message); }
    }
}

// ทำงานในโปรเซสของ server (เหมาะกับเครื่องเดียว ถ้า deploy หลายเครื่องให้ย้ายไปเป็น cron job เครื่องเดียว)
export function startOrderSweeper() {
    const run = () => sweep().catch((e) => console.error("order sweeper:", e.message));
    setTimeout(run, 30 * 1000).unref?.();
    setInterval(run, EVERY_MS).unref?.();
}