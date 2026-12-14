import supabase from "../config/supabase.js";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { OAuth2Client } from "google-auth-library";
import { finishLogin, clearAuthCookie, publicUser } from "../utils/session.js";
import { loginFailLimiter, emailKey } from "../middleware/loginLimiter.js";
import { sendAccountExistsEmail } from "../utils/mailer.js";
import { issueVerificationToken } from "./emailVerifyController.js";
import { permissionsFor } from "../utils/permissions.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^0\d{9}$/;
const MAX_ATTEMPTS = () => Number(process.env.MAX_LOGIN_ATTEMPTS) || 5;
const LOCK_MINUTES = () => Number(process.env.LOCK_TIME_MINUTES) || 15;

// hash หลอก ใช้เทียบรหัสผ่านเมื่อไม่พบอีเมล เพื่อให้เวลาตอบเท่ากัน (กัน timing attack เดาอีเมล)
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", 12);

const isStr = (v) => typeof v === "string";
const GENERIC_LOGIN_ERROR = { success: false, message: "Email หรือ Password ไม่ถูกต้อง" };

const lockedPayload = (seconds) => ({
    success: false,
    code: "LOCKED",
    message: "บัญชีถูกล็อกชั่วคราว",
    retry_after_seconds: seconds,
    max_attempts: MAX_ATTEMPTS(),
    lock_minutes: LOCK_MINUTES(),
});

// ตอบเมื่อ login ไม่สำเร็จ: ใช้ตัวนับตามอีเมลที่พิมพ์ (loginFailLimiter) ทุกอีเมลได้ผลเหมือนกัน
// ไม่ว่ามีบัญชีจริงหรือไม่ จึงบอก "เหลืออีก N ครั้ง" และ "ถูกล็อก" ได้โดยไม่เปิดเผยว่าอีเมลไหนมีอยู่
const failResponse = (req, res) => {
    const left = req.rateLimit?.remaining;
    if (left === 0) return res.status(429).json(lockedPayload(LOCK_MINUTES() * 60));
    return res.status(401).json({
        ...GENERIC_LOGIN_ERROR,
        attempts_left: left,
        max_attempts: MAX_ATTEMPTS(),
        lock_minutes: LOCK_MINUTES(),
    });
};

// =====================================
// REGISTER
// =====================================
export const register = async (req, res) => {
    try {
        const { email, password, full_name, phone, terms_accepted } = req.body || {};

        if (![email, password, full_name].every(isStr)) {
            return res.status(400).json({ success: false, message: "กรุณากรอกข้อมูลให้ครบ" });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const name = full_name.trim();
        const cleanPhone = isStr(phone) ? phone.replace(/[\s-]/g, "") : "";

        if (!EMAIL_RE.test(normalizedEmail) || normalizedEmail.length > 254)
            return res.status(400).json({ success: false, message: "รูปแบบ Email ไม่ถูกต้อง" });
        if (password.length < 10 || Buffer.byteLength(password, "utf8") > 72)
            // bcrypt ตัดรหัสผ่านที่เกิน 72 bytes เงียบ ๆ จึงต้องปฏิเสธ
            return res.status(400).json({ success: false, message: "Password ต้องยาว 10 ตัวอักษรขึ้นไป และไม่เกิน 72 bytes" });
        if (name.length < 2 || name.length > 100)
            return res.status(400).json({ success: false, message: "ชื่อไม่ถูกต้อง" });
        if (cleanPhone && !PHONE_RE.test(cleanPhone))
            return res.status(400).json({ success: false, message: "เบอร์โทรไม่ถูกต้อง" });
        if (terms_accepted !== true)
            return res.status(400).json({ success: false, message: "กรุณายอมรับเงื่อนไขการใช้งาน" });

        // คำตอบเหมือนกันทุกกรณี ไม่บอกว่าอีเมลนี้มีในระบบแล้วหรือไม่
        const done = () =>
            res.status(201).json({ success: true, message: "สมัครสมาชิกสำเร็จ" });

        // email เป็น citext จึงใช้ eq ได้ (ห้ามใช้ ilike เพราะ % และ _ เป็น wildcard)
        const { data: existing, error: findError } = await supabase
            .from("users")
            .select("id")
            .eq("email", normalizedEmail)
            .is("deleted_at", null)
            .maybeSingle();
        if (findError) throw findError;
        if (existing) {
            // hash เหมือนสมัครใหม่ เพื่อให้เวลาตอบใกล้เคียงกัน แล้วแจ้งเจ้าของบัญชีทางอีเมลแทนการบอกบนหน้าเว็บ
            await bcrypt.hash(password, Number(process.env.BCRYPT_SALT_ROUNDS) || 12);
            sendAccountExistsEmail({ to: normalizedEmail }).catch(() => {});
            return done();
        }

        const passwordHash = await bcrypt.hash(password, Number(process.env.BCRYPT_SALT_ROUNDS) || 12);

        const { data: created, error } = await supabase.from("users").insert({
            email: normalizedEmail,
            password_hash: passwordHash,
            full_name: name,
            phone: cleanPhone || null,
            role: "customer", // ไม่รับ role จาก client เด็ดขาด
            is_active: true,
            mfa_enabled: false,
            failed_login_count: 0,
        }).select("id, email, full_name").single();

        if (error) {
            if (error.code === "23505") return done(); // สมัครซ้ำพร้อมกัน (unique violation)
            throw error;
        }
        // ส่งอีเมลยืนยันเบื้องหลัง ไม่รอ เพื่อให้เวลาตอบใกล้เคียงกับกรณีอีเมลซ้ำ
        issueVerificationToken(created).catch((e) => console.error("issueVerificationToken:", e.message));
        return done();
    } catch (error) {
        console.error("Register Error:", error.message);
        return res.status(500).json({ success: false, message: "เกิดข้อผิดพลาดในการสมัครสมาชิก" });
    }
};

// =====================================
// LOGIN
// =====================================
export const login = async (req, res) => {
    try {
        const { email, password, remember } = req.body || {};

        if (!isStr(email) || !isStr(password) || !email || !password || password.length > 128) {
            return res.status(400).json({ success: false, message: "กรุณากรอก Email และ Password" });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const { data: user, error } = await supabase
            .from("users")
            .select("*")
            .eq("email", normalizedEmail)
            .is("deleted_at", null)
            .maybeSingle();
        if (error) throw error;

        // เทียบรหัสผ่านเสมอ แม้ไม่พบผู้ใช้ เพื่อให้เวลาตอบเท่ากัน
        const isMatch = await bcrypt.compare(password, user?.password_hash || DUMMY_HASH);

        if (!user) return failResponse(req, res);

        // บัญชีถูกล็อกใน DB (เช่นล็อกจากอุปกรณ์อื่น) -> แจ้งเวลาที่เหลือ
        if (user.locked_until && new Date(user.locked_until) > new Date()) {
            const secs = Math.max(1, Math.ceil((new Date(user.locked_until).getTime() - Date.now()) / 1000));
            return res.status(429).json(lockedPayload(secs));
        }

        if (!isMatch) {
            // นับแบบ atomic ผ่านฟังก์ชันใน DB (002_supabase.sql)
            const { error: rpcError } = await supabase.rpc("mfa_register_failure", {
                p_user: user.id,
                p_max: MAX_ATTEMPTS(),
                p_lock_minutes: LOCK_MINUTES(),
            });
            if (rpcError) throw rpcError;
            return failResponse(req, res);
        }

        // รหัสผ่านถูกแล้วค่อยเช็กสถานะ (ไม่ให้คนเดารหัสรู้ว่าบัญชีถูกปิด)
        if (!user.is_active) {
            loginFailLimiter.resetKey(emailKey(req)); // รหัสผ่านถูกต้อง ไม่นับเป็นครั้งที่ผิด
            return res.status(403).json({ success: false, code: "ACCOUNT_SUSPENDED", message: "บัญชีถูกระงับ" });
        }

        loginFailLimiter.resetKey(emailKey(req)); // รหัสผ่านถูก -> ล้างตัวนับครั้งที่ผิด

        // ต้องยืนยันอีเมลก่อนเข้าสู่ระบบ (เช็กหลังรหัสผ่านถูกแล้ว จึงไม่เปิดเผยสถานะบัญชีให้คนนอก)
        if (!user.email_verified_at) {
            return res.status(403).json({
                success: false,
                code: "EMAIL_NOT_VERIFIED",
                message: "กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ",
            });
        }

        // เปิด MFA: ออก mfa_token อายุสั้น (ยังไม่ออก session) ให้ไปยืนยันที่ /auth/mfa/verify
        if (user.mfa_enabled) {
            return finishLogin(res, user, { remember: !!remember });
        }

        const { error: resetError } = await supabase
            .from("users")
            .update({ failed_login_count: 0, locked_until: null, updated_at: new Date().toISOString() })
            .eq("id", user.id);
        if (resetError) throw resetError;

        return finishLogin(res, user, { remember: !!remember }); // ตั้ง httpOnly cookie
    } catch (error) {
        console.error("Login Error:", error.message);
        return res.status(500).json({ success: false, message: "เกิดข้อผิดพลาดในการเข้าสู่ระบบ" });
    }
};

// =====================================
// LOGOUT / ME
// =====================================
export const logout = (req, res) => {
    clearAuthCookie(res);
    res.json({ success: true });
};

export const me = (req, res) => {
    res.json({ user: publicUser(req.user), permissions: permissionsFor(req.user.role) });
};

// =====================================
// GOOGLE LOGIN / SIGN-UP
// =====================================
let googleClient;
const getGoogleClient = () => (googleClient ??= new OAuth2Client());
const randomPasswordHash = () => bcrypt.hash(crypto.randomBytes(32).toString("hex"), 12);

export const googleLogin = async (req, res) => {
    const fail = () => res.status(401).json({ success: false, message: "เข้าสู่ระบบด้วย Google ไม่สำเร็จ" });

    try {
        const clientId = process.env.GOOGLE_CLIENT_ID;
        if (!clientId) {
            console.error("GOOGLE_CLIENT_ID ยังไม่ได้ตั้งค่าใน .env");
            return res.status(500).json({ success: false, message: "เกิดข้อผิดพลาดในการเข้าสู่ระบบ" });
        }

        const { credential } = req.body || {};
        if (!isStr(credential) || credential.length > 4096)
            return res.status(400).json({ success: false, message: "ข้อมูลไม่ถูกต้อง" });

        // ตรวจ ID token กับ Google เอง: ลายเซ็น, issuer, หมดอายุ และ audience ต้องเป็น Client ID ของเรา
        let payload;
        try {
            const ticket = await getGoogleClient().verifyIdToken({ idToken: credential, audience: clientId });
            payload = ticket.getPayload();
        } catch {
            return fail();
        }

        // ยอมรับเฉพาะอีเมลที่ Google ยืนยันแล้ว
        if (!payload?.sub || !isStr(payload.email) || payload.email_verified !== true) return fail();

        const email = payload.email.trim().toLowerCase();
        const now = new Date().toISOString();

        // 1) หาจาก google_sub (ตัวระบุที่ไม่เปลี่ยน) ไม่ใช้อีเมลเป็นตัวระบุหลัก
        const bySub = await supabase
            .from("users").select("*").eq("google_sub", payload.sub).is("deleted_at", null).maybeSingle();
        if (bySub.error) throw bySub.error;
        let user = bySub.data;

        if (!user) {
            // 2) มีบัญชีอีเมลนี้อยู่แล้ว -> ผูกกับ Google
            const byEmail = await supabase
                .from("users").select("*").eq("email", email).is("deleted_at", null).maybeSingle();
            if (byEmail.error) throw byEmail.error;

            if (byEmail.data) {
                const existing = byEmail.data;
                if (existing.google_sub && existing.google_sub !== payload.sub) return fail();

                const patch = { google_sub: payload.sub, updated_at: now };
                if (!existing.email_verified_at) {
                    // กัน pre-hijacking: อีเมลนี้ยังไม่เคยยืนยันความเป็นเจ้าของ (ใครก็สมัครแทนไว้ได้)
                    // เมื่อ Google ยืนยันแล้ว ให้ถือว่าเจ้าของตัวจริงมาแล้ว และ "ทำลายรหัสผ่านเดิม"
                    patch.email_verified_at = now;
                    patch.password_hash = await randomPasswordHash();
                    patch.password_changed_at = now;
                }
                const upd = await supabase.from("users").update(patch).eq("id", existing.id).select("*").single();
                if (upd.error) throw upd.error;
                user = upd.data;
            } else {
                // 3) ไม่มีบัญชี -> สร้างใหม่ (role = customer เสมอ)
                const name = (isStr(payload.name) && payload.name.trim()) || email.split("@")[0];
                const ins = await supabase
                    .from("users")
                    .insert({
                        email,
                        password_hash: await randomPasswordHash(), // บัญชี Google ไม่มีรหัสผ่านที่ใช้ได้จริง
                        full_name: name.slice(0, 100),
                        phone: null,
                        role: "customer",
                        is_active: true,
                        mfa_enabled: false,
                        failed_login_count: 0,
                        google_sub: payload.sub,
                        email_verified_at: now,
                    })
                    .select("*")
                    .single();
                if (ins.error) {
                    if (ins.error.code === "23505") return fail(); // สร้างซ้ำพร้อมกัน ให้ลองใหม่
                    throw ins.error;
                }
                user = ins.data;
            }
        }

        if (!user.is_active) return res.status(403).json({ success: false, code: "ACCOUNT_SUSPENDED", message: "บัญชีถูกระงับ" });
        if (user.locked_until && new Date(user.locked_until) > new Date()) {
            const secs = Math.max(1, Math.ceil((new Date(user.locked_until).getTime() - Date.now()) / 1000));
            return res.status(429).json(lockedPayload(secs));
        }

        // ถ้าบัญชีเปิด MFA จะได้ mfa_token แทน session (ไม่ข้าม MFA)
        return finishLogin(res, user, { remember: false });
    } catch (error) {
        console.error("Google Login Error:", error.message);
        return res.status(500).json({ success: false, message: "เกิดข้อผิดพลาดในการเข้าสู่ระบบ" });
    }
};