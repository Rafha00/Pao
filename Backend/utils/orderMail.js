import supabase from "../config/supabase.js";
import { sendOrderEmail } from "./mailer.js";

// โหลดข้อมูลออเดอร์จากฐานข้อมูลเอง (ไม่รับข้อมูลจากภายนอก) แล้วส่งอีเมลแจ้งเจ้าของออเดอร์
// เรียกแบบไม่รอผล (void notifyOrder(...)) ส่งไม่สำเร็จจะไม่กระทบการทำงานหลัก
export async function notifyOrder(orderId, kind, extra = {}) {
    try {
        const { data: order, error } = await supabase
            .from("orders").select("id, order_no, total, shipping_fee, user_id, carrier, tracking_no").eq("id", orderId).maybeSingle();
        if (error || !order) return;

        const [userRes, itemsRes] = await Promise.all([
            supabase.from("users").select("email, full_name").eq("id", order.user_id).maybeSingle(),
            supabase.from("order_items").select("product_name, quantity, line_total").eq("order_id", orderId),
        ]);
        if (!userRes.data?.email) return;
        await sendOrderEmail({ to: userRes.data.email, name: userRes.data.full_name, kind, order, items: itemsRes.data || [], extra });
    } catch (e) {
        console.error("notifyOrder:", kind, e.message);
    }
}