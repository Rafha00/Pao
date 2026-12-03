import crypto from "crypto";
import bcrypt from "bcrypt";
import supabase from "../config/supabase.js";
import { sha256 } from "../utils/crypto.js";
import { clearAuthCookie } from "../utils/session.js";
import { loginFailLimiter } from "../middleware/loginLimiter.js";
import { sendResetEmail, sendPasswordChangedEmail } from "../utils/mailer.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/; // base64url ของ 32 bytes
const TOKEN_MINUTES = 30;
const MAX_PER_HOUR = 3;

// ตอบเหมือนกันเสมอ ไม่บอกว่าอีเมลมีในระบบหรือไม่
const GENERIC = {
    success: true,
    message: "หากอีเมลนี้มีบัญชีอยู่ในระบบ เราได้ส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ไปให้แล้ว",
};

async function issueResetToken(user) {
    const since = new Date(Date.now() - 3600 * 1000).toISOString();
    const { count, error } = await supabase
        .from("password_reset_tokens")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("created_at", since);
    if (error) throw error;
    if ((count ?? 0) >= MAX_PER_HOUR) return; // ขอถี่เกินไป: ข้ามเงียบ ๆ (กันถูกยิงอีเมลรบกวน)

    const now = new Date().toISOString();
    // ยกเลิกลิงก์เก่าที่ยังไม่ได้ใช้ ให้เหลือลิงก์ล่าสุดอันเดียว
    await supabase.from("password_reset_tokens").update({ used_at: now }).eq("user_id", user.id).is("used_at", null);

    const token = crypto.randomBytes(32).toString("base64url");
    const ins = await supabase.from("password_reset_tokens").insert({
        user_id: user.id,
        token_hash: sha256(token),
        expires_at: new Date(Date.now() + TOKEN_MINUTES * 60 * 1000).toISOString(),
    });
    if (ins.error) throw ins.error;

    await sendResetEmail({ to: user.email, name: user.full_name, token, minutes: TOKEN_MINUTES });
}

// POST /auth/forgot-password  { email }
export const forgotPassword = async (req, res) => {
    try {
        const email = req.body?.email;
        if (typeof email !== "string" || email.length > 254)
            return res.status(400).json({ success: false, message: "รูปแบบอีเมลไม่ถูกต้อง" });
        const normalized = email.trim().toLowerCase();
        if (!EMAIL_RE.test(normalized))
            return res.status(400).json({ success: false, message: "รูปแบบอีเมลไม่ถูกต้อง" });

        const { data: user, error } = await supabase
            .from("users")
            .select("id, email, full_name, is_active")
            .eq("email", normalized)
            .is("deleted_at", null)
            .maybeSingle();
        if (error) throw error;

        // ทำงานส่งอีเมลเบื้องหลัง ไม่รอ เพื่อให้เวลาตอบเท่ากันทั้งกรณีมีและไม่มีบัญชี
        if (user?.is_active) issueResetToken(user).catch((e) => console.error("issueResetToken:", e.message));

        return res.json(GENERIC);
    } catch (e) {
        console.error("forgotPassword:", e.message);
        return res.status(500).json({ success: false, message: "เกิดข้อผิดพลาด กรุณาลองใหม่ภายหลัง" });
    }
};

// POST /auth/reset-password  { token, password }
export const resetPassword = async (req, res) => {
    try {
        const { token, password } = req.body || {};
        const invalid = () =>
            res.status(400).json({ success: false, code: "INVALID_TOKEN", message: "ลิงก์ไม่ถูกต้องหรือหมดอายุ" });

        if (typeof token !== "string" || !TOKEN_RE.test(token) || typeof password !== "string") return invalid();
        // ตรวจรหัสผ่านก่อนใช้ token เพื่อไม่ให้ลิงก์ถูกใช้ทิ้งโดยเปล่าประโยชน์
        if (password.length < 10 || Buffer.byteLength(password, "utf8") > 72)
            return res.status(400).json({ success: false, message: "รหัสผ่านต้องยาว 10 ตัวอักษรขึ้นไป และไม่เกิน 72 bytes" });

        const now = new Date().toISOString();

        // ใช้ token แบบ atomic: ใช้ได้ครั้งเดียว ต้องยังไม่หมดอายุ
        const consumed = await supabase
            .from("password_reset_tokens")
            .update({ used_at: now })
            .eq("token_hash", sha256(token))
            .is("used_at", null)
            .gt("expires_at", now)
            .select("user_id");
        if (consumed.error) throw consumed.error;
        if (!consumed.data?.length) return invalid();

        const userId = consumed.data[0].user_id;
        const { data: user, error } = await supabase
            .from("users")
            .select("id, email, full_name, is_active, email_verified_at")
            .eq("id", userId)
            .is("deleted_at", null)
            .maybeSingle();
        if (error) throw error;
        if (!user || !user.is_active) return invalid();

        const hash = await bcrypt.hash(password, Number(process.env.BCRYPT_SALT_ROUNDS) || 12);
        const upd = await supabase
            .from("users")
            .update({
                password_hash: hash,
                password_changed_at: now, // authenticate จะปฏิเสธ session ที่ออกก่อนเวลานี้ -> ออกจากทุกอุปกรณ์
                failed_login_count: 0,
                locked_until: null,
                email_verified_at: user.email_verified_at ?? now, // ได้รับอีเมลและกดลิงก์ = ยืนยันเจ้าของอีเมลแล้ว
                updated_at: now,
            })
            .eq("id", user.id)
            .select("id");
        if (upd.error) throw upd.error;
        if (upd.data?.length !== 1) throw new Error("อัปเดตรหัสผ่านไม่สำเร็จ");

        // ยกเลิกลิงก์อื่นที่ยังค้างอยู่ และล้างตัวนับล็อกของ popup
        await supabase.from("password_reset_tokens").update({ used_at: now }).eq("user_id", user.id).is("used_at", null);
        loginFailLimiter.resetKey(user.email.toLowerCase());

        // ไม่ login ให้อัตโนมัติ: ถ้าเปิด MFA ไว้ ต้องผ่าน MFA ตอนเข้าสู่ระบบครั้งถัดไป (รีเซ็ตรหัสผ่านไม่ข้าม MFA)
        clearAuthCookie(res);
        sendPasswordChangedEmail({ to: user.email, name: user.full_name }).catch(() => {});

        return res.json({ success: true, message: "ตั้งรหัสผ่านใหม่สำเร็จ" });
    } catch (e) {
        console.error("resetPassword:", e.message);
        return res.status(500).json({ success: false, message: "เกิดข้อผิดพลาด กรุณาลองใหม่ภายหลัง" });
    }
};