import supabase from "../config/supabase.js";
import { logAudit } from "../utils/audit.js";
import { loginFailLimiter } from "../middleware/loginLimiter.js";
import { ALL_ROLES } from "../utils/permissions.js";

// ต้องตรงกับค่าใน enum user_role (รัน 007_roles.sql ก่อน)
const ROLES = ALL_ROLES;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const USER_COLS =
    "id, email, full_name, phone, role, is_active, mfa_enabled, email_verified_at, locked_until, failed_login_count, created_at";

const bad = (res, message = "ข้อมูลไม่ถูกต้อง") => res.status(400).json({ success: false, message });
const fail = (res, tag, e) => {
    console.error(tag, e.message);
    return res.status(500).json({ success: false, message: "เกิดข้อผิดพลาด กรุณาลองใหม่ภายหลัง" });
};
const clampInt = (v, min, max, d) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
};

// ไม่เคยเลือก password_hash / mfa_secret ออกมาเลย
const findUser = async (id) => {
    const { data, error } = await supabase.from("users").select(USER_COLS).eq("id", id).is("deleted_at", null).maybeSingle();
    if (error) throw error;
    return data;
};

export const stats = async (req, res) => {
    try {
        const count = async (f) => {
            const { count: n, error } = await f(
                supabase.from("users").select("id", { count: "exact", head: true }).is("deleted_at", null)
            );
            if (error) throw error;
            return n ?? 0;
        };
        const now = new Date().toISOString();
        const [total, active, unverified, admins, mfa, locked] = await Promise.all([
            count((q) => q),
            count((q) => q.eq("is_active", true)),
            count((q) => q.is("email_verified_at", null)),
            count((q) => q.eq("role", "admin")),
            count((q) => q.eq("mfa_enabled", true)),
            count((q) => q.gt("locked_until", now)),
        ]);
        res.json({ total, active, inactive: total - active, unverified, admins, mfa, locked });
    } catch (e) {
        fail(res, "admin.stats", e);
    }
};

export const listUsers = async (req, res) => {
    try {
        const page = clampInt(req.query.page, 1, 10000, 1);
        const size = clampInt(req.query.pageSize, 5, 50, 20);
        let q = supabase.from("users").select(USER_COLS, { count: "exact" }).is("deleted_at", null);

        // ล้างตัวอักษรพิเศษของ PostgREST/LIKE ออก กันแทรกเงื่อนไขในตัวกรอง
        const search = typeof req.query.q === "string" ? req.query.q.replace(/[^\p{L}\p{N}\s@.+-]/gu, "").trim().slice(0, 50) : "";
        if (search) q = q.or(`email.ilike.%${search}%,full_name.ilike.%${search}%,phone.ilike.%${search}%`);

        if (ROLES.includes(req.query.role)) q = q.eq("role", req.query.role);
        switch (req.query.status) {
            case "active": q = q.eq("is_active", true); break;
            case "inactive": q = q.eq("is_active", false); break;
            case "locked": q = q.gt("locked_until", new Date().toISOString()); break;
            case "unverified": q = q.is("email_verified_at", null); break;
            default: break;
        }

        const from = (page - 1) * size;
        const { data, count, error } = await q.order("created_at", { ascending: false }).range(from, from + size - 1);
        if (error) throw error;
        res.json({ users: data, total: count ?? 0, page, pageSize: size });
    } catch (e) {
        fail(res, "admin.listUsers", e);
    }
};

export const getUser = async (req, res) => {
    try {
        const { id } = req.params;
        if (!UUID_RE.test(id)) return bad(res);
        const user = await findUser(id);
        if (!user) return res.status(404).json({ success: false, message: "ไม่พบผู้ใช้" });

        const { data: history, error } = await supabase
            .from("audit_logs")
            .select("id, action, meta, created_at, actor:actor_id(email, full_name)")
            .eq("target_user_id", id)
            .order("created_at", { ascending: false })
            .limit(20);
        if (error) throw error;
        res.json({ user, history });
    } catch (e) {
        fail(res, "admin.getUser", e);
    }
};

export const updateRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { role } = req.body || {};
        if (!UUID_RE.test(id) || !ROLES.includes(role)) return bad(res);
        if (id === req.user.id)
            return res.status(403).json({ success: false, message: "ไม่สามารถเปลี่ยนบทบาทของตัวเองได้" });

        const target = await findUser(id);
        if (!target) return res.status(404).json({ success: false, message: "ไม่พบผู้ใช้" });
        if (target.role === role) return res.json({ success: true, user: target });
        if (role !== "customer" && !target.email_verified_at)
            return bad(res, "ต้องยืนยันอีเมลของบัญชีนี้ก่อน จึงจะตั้งเป็นบทบาทหลังบ้านได้");

        const { data, error } = await supabase
            .from("users")
            .update({ role, updated_at: new Date().toISOString() })
            .eq("id", id)
            .is("deleted_at", null)
            .select(USER_COLS);
        if (error) throw error;
        if (data?.length !== 1) return res.status(404).json({ success: false, message: "ไม่พบผู้ใช้" });

        await logAudit(req, "user.role_changed", id, { from: target.role, to: role });
        res.json({ success: true, user: data[0] });
    } catch (e) {
        fail(res, "admin.updateRole", e);
    }
};

export const updateStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { is_active } = req.body || {};
        if (!UUID_RE.test(id) || typeof is_active !== "boolean") return bad(res);
        if (id === req.user.id)
            return res.status(403).json({ success: false, message: "ไม่สามารถระงับบัญชีของตัวเองได้" });

        const target = await findUser(id);
        if (!target) return res.status(404).json({ success: false, message: "ไม่พบผู้ใช้" });
        if (target.is_active === is_active) return res.json({ success: true, user: target });

        // authenticate ตรวจ is_active จาก DB ทุก request จึงมีผลทันที ผู้ถูกระงับถูกเด้งออกทุกอุปกรณ์
        const { data, error } = await supabase
            .from("users")
            .update({ is_active, updated_at: new Date().toISOString() })
            .eq("id", id)
            .is("deleted_at", null)
            .select(USER_COLS);
        if (error) throw error;
        if (data?.length !== 1) return res.status(404).json({ success: false, message: "ไม่พบผู้ใช้" });

        await logAudit(req, is_active ? "user.activated" : "user.deactivated", id, {});
        res.json({ success: true, user: data[0] });
    } catch (e) {
        fail(res, "admin.updateStatus", e);
    }
};

export const unlockUser = async (req, res) => {
    try {
        const { id } = req.params;
        if (!UUID_RE.test(id)) return bad(res);
        const target = await findUser(id);
        if (!target) return res.status(404).json({ success: false, message: "ไม่พบผู้ใช้" });

        const { data, error } = await supabase
            .from("users")
            .update({ failed_login_count: 0, locked_until: null, updated_at: new Date().toISOString() })
            .eq("id", id)
            .select(USER_COLS);
        if (error) throw error;

        loginFailLimiter.resetKey(target.email.toLowerCase()); // ล้างตัวนับของ popup ด้วย
        await logAudit(req, "user.unlocked", id, {});
        res.json({ success: true, user: data?.[0] ?? target });
    } catch (e) {
        fail(res, "admin.unlockUser", e);
    }
};

export const listAudit = async (req, res) => {
    try {
        const page = clampInt(req.query.page, 1, 10000, 1);
        const size = clampInt(req.query.pageSize, 5, 50, 20);
        let q = supabase
            .from("audit_logs")
            .select("id, action, meta, ip, created_at, actor:actor_id(email, full_name), target:target_user_id(email, full_name)", { count: "exact" });
        if (typeof req.query.action === "string" && /^[a-z_.]{1,40}$/.test(req.query.action)) q = q.eq("action", req.query.action);

        const from = (page - 1) * size;
        const { data, count, error } = await q.order("created_at", { ascending: false }).range(from, from + size - 1);
        if (error) throw error;
        res.json({ logs: data, total: count ?? 0, page, pageSize: size });
    } catch (e) {
        fail(res, "admin.listAudit", e);
    }
};