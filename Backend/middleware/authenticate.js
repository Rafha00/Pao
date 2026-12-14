import jwt from "jsonwebtoken";
import supabase from "../config/supabase.js";
import { COOKIE, clearAuthCookie } from "../utils/session.js";

export const authenticate = async (req, res, next) => {
    try {
        const token = req.cookies?.[COOKIE]; // อ่านจาก httpOnly cookie เท่านั้น
        if (!token) {
            return res.status(401).json({ success: false, message: "กรุณาเข้าสู่ระบบก่อน" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const { data: user, error } = await supabase
            .from("users")
            .select("id, email, full_name, phone, role, is_active, mfa_enabled, password_changed_at")
            .eq("id", decoded.id)
            .is("deleted_at", null)
            .maybeSingle();

        if (error) throw error;

        if (!user) {
            return res.status(401).json({ success: false, message: "บัญชีไม่สามารถใช้งานได้" });
        }

        // token ถูกต้อง (ผู้ถือคือเจ้าของบัญชีจริง) แต่ถูกระงับ -> บอกเหตุผล ให้หน้าเว็บแสดง popup และเด้งออกจากระบบ
        if (!user.is_active) {
            clearAuthCookie(res);
            return res.status(403).json({ success: false, code: "ACCOUNT_SUSPENDED", message: "บัญชีถูกระงับ" });
        }

        // เปลี่ยนรหัสผ่านแล้ว session ที่ออกก่อนหน้านั้นใช้ไม่ได้ (iat เป็นวินาที จึงเผื่อ 1 วินาที)
        if (user.password_changed_at && decoded.iat * 1000 + 1000 <= new Date(user.password_changed_at).getTime()) {
            return res.status(401).json({ success: false, message: "กรุณาเข้าสู่ระบบใหม่" });
        }

        // บัญชีที่เปิด MFA ต้องมี session ที่ผ่าน MFA แล้วเท่านั้น
        if (user.mfa_enabled && !decoded.mfa) {
            return res.status(403).json({ success: false, mfa_required: true, message: "บัญชีต้องผ่านการยืนยัน MFA" });
        }

        req.user = user;
        req.session = { mfa: !!decoded.mfa };
        next();
    } catch (error) {
        if (error.name === "TokenExpiredError" || error.name === "JsonWebTokenError") {
            return res.status(401).json({ success: false, message: "กรุณาเข้าสู่ระบบใหม่" });
        }
        console.error("Authenticate Error:", error.message);
        return res.status(500).json({ success: false, message: "เกิดข้อผิดพลาดในการตรวจสอบสิทธิ์" });
    }
};

export default authenticate;