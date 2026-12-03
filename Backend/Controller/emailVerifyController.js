import crypto from "crypto";
import supabase from "../config/supabase.js";
import { sha256 } from "../utils/crypto.js";
import { sendVerifyEmail } from "../utils/mailer.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;
const TOKEN_HOURS = 24;
const maxPerHour = () => (process.env.NODE_ENV === "production" ? 3 : 20);

const RESEND_GENERIC = {
    success: true,
    message: "หากอีเมลนี้ยังไม่ได้ยืนยัน เราได้ส่งลิงก์ยืนยันไปให้แล้ว",
};

// สร้าง token แล้วส่งอีเมลยืนยัน (ใช้ทั้งตอนสมัครและตอนขอส่งใหม่)
export async function issueVerificationToken(user) {
    const since = new Date(Date.now() - 3600 * 1000).toISOString();
    const { count, error } = await supabase
        .from("email_verification_tokens")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("created_at", since);
    if (error) throw error;
    if ((count ?? 0) >= maxPerHour()) return; // ขอถี่เกินไป ข้ามเงียบ ๆ (กันถูกยิงอีเมลรบกวน)

    const now = new Date().toISOString();
    await supabase.from("email_verification_tokens").update({ used_at: now }).eq("user_id", user.id).is("used_at", null);

    const token = crypto.randomBytes(32).toString("base64url");
    const ins = await supabase.from("email_verification_tokens").insert({
        user_id: user.id,
        token_hash: sha256(token),
        expires_at: new Date(Date.now() + TOKEN_HOURS * 3600 * 1000).toISOString(),
    });
    if (ins.error) throw ins.error;

    await sendVerifyEmail({ to: user.email, name: user.full_name, token, hours: TOKEN_HOURS });
}

// POST /auth/verify-email  { token }
export const verifyEmail = async (req, res) => {
    try {
        const { token } = req.body || {};
        const invalid = () =>
            res.status(400).json({ success: false, code: "INVALID_TOKEN", message: "ลิงก์ไม่ถูกต้องหรือหมดอายุ" });
        if (typeof token !== "string" || !TOKEN_RE.test(token)) return invalid();

        const now = new Date().toISOString();
        // ใช้ token แบบ atomic: ใช้ได้ครั้งเดียว และต้องยังไม่หมดอายุ
        const consumed = await supabase
            .from("email_verification_tokens")
            .update({ used_at: now })
            .eq("token_hash", sha256(token))
            .is("used_at", null)
            .gt("expires_at", now)
            .select("user_id");
        if (consumed.error) throw consumed.error;
        if (!consumed.data?.length) return invalid();

        const userId = consumed.data[0].user_id;
        const upd = await supabase
            .from("users")
            .update({ email_verified_at: now, updated_at: now })
            .eq("id", userId)
            .is("email_verified_at", null)
            .is("deleted_at", null)
            .select("id");
        if (upd.error) throw upd.error; // ถ้ายืนยันไว้แล้ว แถวจะว่าง ถือว่าสำเร็จเหมือนกัน

        await supabase.from("email_verification_tokens").update({ used_at: now }).eq("user_id", userId).is("used_at", null);
        return res.json({ success: true, message: "ยืนยันอีเมลสำเร็จ" });
    } catch (e) {
        console.error("verifyEmail:", e.message);
        return res.status(500).json({ success: false, message: "เกิดข้อผิดพลาด กรุณาลองใหม่ภายหลัง" });
    }
};

// POST /auth/resend-verification  { email }  ตอบเหมือนกันเสมอ ไม่บอกว่าอีเมลมีในระบบหรือไม่
export const resendVerification = async (req, res) => {
    try {
        const email = req.body?.email;
        if (typeof email !== "string" || email.length > 254 || !EMAIL_RE.test(email.trim()))
            return res.status(400).json({ success: false, message: "รูปแบบอีเมลไม่ถูกต้อง" });

        const { data: user, error } = await supabase
            .from("users")
            .select("id, email, full_name, is_active, email_verified_at")
            .eq("email", email.trim().toLowerCase())
            .is("deleted_at", null)
            .maybeSingle();
        if (error) throw error;

        if (user?.is_active && !user.email_verified_at)
            issueVerificationToken(user).catch((e) => console.error("issueVerificationToken:", e.message));

        return res.json(RESEND_GENERIC);
    } catch (e) {
        console.error("resendVerification:", e.message);
        return res.status(500).json({ success: false, message: "เกิดข้อผิดพลาด กรุณาลองใหม่ภายหลัง" });
    }
};