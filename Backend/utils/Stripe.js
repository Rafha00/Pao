import Stripe from "stripe";

let client;
// อ่านคีย์ตอนเรียกใช้ (dotenv โหลดหลัง import) ถ้าไม่ตั้งคีย์จะคืน null และระบบชำระเงินจะตอบว่ายังไม่พร้อม
export const getStripe = () => {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) return null;
    return (client ??= new Stripe(key));
};