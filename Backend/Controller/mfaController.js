import crypto from "crypto";
import bcrypt from "bcrypt"; // ถ้าโปรเจกต์ใช้ bcryptjs หรือ argon2 ให้เปลี่ยนตรงนี้
import QRCode from "qrcode";
import { authenticator } from "otplib";

import supabase from "../config/supabase.js";
import { encrypt, decrypt, sha256 } from "../utils/crypto.js";
import { verifyMfaToken, setAuthCookie, publicUser } from "../utils/session.js";
import { BACKOFFICE_ROLES } from "../utils/permissions.js";

authenticator.options = { window: 1 }; // ยอมคลาดเคลื่อน ±30 วินาที

const MAX_FAILS = 5;
const LOCK_MIN = 15;

const lockedBody = (seconds) => ({
    code: "LOCKED",
    message: "locked",
    retry_after_seconds: seconds,
    max_attempts: MAX_FAILS,
    lock_minutes: LOCK_MIN,
});

const must = ({ data, error }) => {
    if (error) throw error;
    return data;
};

const getUser = async (id) =>
    must(
        await supabase
            .from("users")
            .select("*")
            .eq("id", id)
            .eq("is_active", true)
            .is("deleted_at", null)
            .maybeSingle()
    );

// ตรวจ TOTP และ "ใช้ step นั้นแบบ atomic" กัน replay (UPDATE เดียวมีเงื่อนไขในตัว)
async function consumeTotp(userId, encSecret, code) {
    if (!/^\d{6}$/.test(code || "") || !encSecret) return false;
    let delta;
    try {
        delta = authenticator.checkDelta(code, decrypt(encSecret));
    } catch {
        return false;
    }
    if (delta === null || delta === undefined) return false;

    const step = Math.floor(Date.now() / 30000) + delta;
    const rows = must(
        await supabase
            .from("users")
            .update({ mfa_last_step: step })
            .eq("id", userId)
            .or(`mfa_last_step.is.null,mfa_last_step.lt.${step}`)
            .select("id")
    );
    return rows.length === 1;
}

async function consumeRecovery(userId, raw) {
    const norm = String(raw || "").toLowerCase().replace(/[^a-f0-9]/g, "");
    if (norm.length !== 16) return false;
    const rows = must(
        await supabase
            .from("mfa_recovery_codes")
            .update({ used_at: new Date().toISOString() })
            .eq("user_id", userId)
            .eq("code_hash", sha256(norm))
            .is("used_at", null)
            .select("id")
    );
    return rows.length === 1;
}

const newRecoveryCodes = () =>
    Array.from({ length: 10 }, () => crypto.randomBytes(8).toString("hex").match(/.{4}/g).join("-"));

/* ---------- login ขั้นที่ 2 (ใช้ mfa_token ไม่ต้องมี session) ---------- */
export const verify = async (req, res) => {
    try {
        const { mfa_token, code, type } = req.body || {};
        if (typeof mfa_token !== "string" || typeof code !== "string" || code.length > 32)
            return res.status(400).json({ message: "invalid" });

        let payload;
        try {
            payload = verifyMfaToken(mfa_token);
        } catch {
            return res.status(410).json({ message: "expired" });
        }

        const user = await getUser(payload.sub);
        if (!user || !user.mfa_enabled) return res.status(401).json({ message: "invalid" });
        if (user.locked_until && new Date(user.locked_until) > new Date()) {
            const secs = Math.max(1, Math.ceil((new Date(user.locked_until).getTime() - Date.now()) / 1000));
            return res.status(423).json(lockedBody(secs));
        }

        const ok =
            type === "recovery"
                ? await consumeRecovery(user.id, code)
                : await consumeTotp(user.id, user.mfa_secret, code);

        if (!ok) {
            must(await supabase.rpc("mfa_register_failure", { p_user: user.id, p_max: MAX_FAILS, p_lock_minutes: LOCK_MIN }));
            // ถึงขั้นนี้ต้องมี mfa_token (ผ่านรหัสผ่านแล้ว) จึงบอกจำนวนครั้งที่เหลือได้
            const attemptsLeft = Math.max(0, MAX_FAILS - ((user.failed_login_count || 0) + 1));
            if (attemptsLeft === 0) return res.status(423).json(lockedBody(LOCK_MIN * 60));
            return res.status(401).json({
                message: "invalid code",
                attempts_left: attemptsLeft,
                max_attempts: MAX_FAILS,
                lock_minutes: LOCK_MIN,
            });
        }

        must(await supabase.from("users").update({ failed_login_count: 0, locked_until: null }).eq("id", user.id));
        setAuthCookie(res, user, { remember: payload.remember, mfa: true });
        return res.json({ user: publicUser(user) });
    } catch (e) {
        console.error("mfa.verify", e.message);
        return res.status(500).json({ message: "error" });
    }
};

/* ---------- ตั้งค่า MFA (ต้อง login แล้ว) ---------- */
export const status = async (req, res) => {
    try {
        const { count, error } = await supabase
            .from("mfa_recovery_codes")
            .select("id", { count: "exact", head: true })
            .eq("user_id", req.user.id)
            .is("used_at", null);
        if (error) throw error;
        res.json({ mfa_enabled: req.user.mfa_enabled, recovery_remaining: count ?? 0 });
    } catch (e) {
        console.error("mfa.status", e.message);
        res.status(500).json({ message: "error" });
    }
};

export const setup = async (req, res) => {
    try {
        const u = await getUser(req.user.id);
        if (!u) return res.status(401).end();
        if (u.mfa_enabled) return res.status(409).json({ message: "already enabled" });

        const secret = authenticator.generateSecret();
        const saved = must(
            await supabase
                .from("users")
                .update({ mfa_secret: encrypt(secret), mfa_last_step: null, updated_at: new Date().toISOString() })
                .eq("id", u.id)
                .select("id")
        );
        // supabase-js ไม่ error เมื่อไม่มีแถวถูกแก้ (เช่นติด RLS หรือใช้ anon key) จึงต้องเช็กเอง
        if (!saved || saved.length !== 1) {
            throw new Error("บันทึก mfa_secret ไม่สำเร็จ: ตรวจสอบว่าใช้ service role key และนโยบาย RLS");
        }
        const uri = authenticator.keyuri(u.email, process.env.APP_NAME || "BAO EXPRESS", secret);
        res.json({ qr: await QRCode.toDataURL(uri), secret });
    } catch (e) {
        console.error("mfa.setup", e.message);
        res.status(500).json({ message: "error" });
    }
};

export const enable = async (req, res) => {
    try {
        const u = await getUser(req.user.id);
        if (!u) return res.status(401).end();
        if (u.mfa_enabled || !u.mfa_secret) return res.status(409).json({ message: "invalid state" });

        if (!(await consumeTotp(u.id, u.mfa_secret, req.body?.code)))
            return res.status(400).json({ message: "invalid code" });

        const codes = newRecoveryCodes();
        must(await supabase.from("mfa_recovery_codes").delete().eq("user_id", u.id));
        must(
            await supabase
                .from("mfa_recovery_codes")
                .insert(codes.map((c) => ({ user_id: u.id, code_hash: sha256(c.replace(/-/g, "")) })))
        );
        const enabled = must(
            await supabase
                .from("users")
                .update({ mfa_enabled: true, updated_at: new Date().toISOString() })
                .eq("id", u.id)
                .select("id")
        );
        if (!enabled || enabled.length !== 1) throw new Error("เปิดใช้งาน MFA ไม่สำเร็จ (ไม่มีแถวถูกแก้ไข)");

        // เพิ่งพิสูจน์ว่าถือแอป Authenticator จริง -> ออก session ใหม่ที่ถือว่าผ่าน MFA แล้ว
        setAuthCookie(res, { ...u, mfa_enabled: true }, { mfa: true });
        // แสดงรหัสสำรองครั้งเดียว (ใน DB เก็บแค่ hash)
        res.json({ recovery_codes: codes });
    } catch (e) {
        console.error("mfa.enable", e.message);
        res.status(500).json({ message: "error" });
    }
};

export const disable = async (req, res) => {
    try {
        const u = await getUser(req.user.id);
        if (!u || !u.mfa_enabled) return res.status(409).json({ message: "invalid state" });
        if (BACKOFFICE_ROLES.includes(u.role)) return res.status(403).json({ message: "backoffice roles must keep MFA" });

        const { password, code } = req.body || {};
        if (typeof password !== "string" || !(await bcrypt.compare(password, u.password_hash)))
            return res.status(401).json({ message: "invalid" });
        if (!(await consumeTotp(u.id, u.mfa_secret, code))) return res.status(401).json({ message: "invalid" });

        must(await supabase.from("mfa_recovery_codes").delete().eq("user_id", u.id));
        must(
            await supabase
                .from("users")
                .update({ mfa_enabled: false, mfa_secret: null, mfa_last_step: null, updated_at: new Date().toISOString() })
                .eq("id", u.id)
        );
        res.json({ ok: true });
    } catch (e) {
        console.error("mfa.disable", e.message);
        res.status(500).json({ message: "error" });
    }
};