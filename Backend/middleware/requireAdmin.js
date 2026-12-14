import { BACKOFFICE_ROLES, can } from "../utils/permissions.js";

// ด่านแรกของหลังบ้าน (ใช้ต่อจาก authenticate): ต้องเป็นบทบาทหลังบ้าน เปิด MFA และเซสชันนี้ผ่าน MFA แล้ว
// role อ่านจาก DB ทุก request (authenticate) ไม่เชื่อค่าใน token
export const requireBackoffice = (req, res, next) => {
    if (!BACKOFFICE_ROLES.includes(req.user?.role))
        return res.status(403).json({ success: false, code: "FORBIDDEN", message: "ไม่มีสิทธิ์เข้าถึง" });
    if (!req.user.mfa_enabled)
        return res.status(403).json({ success: false, code: "MFA_SETUP_REQUIRED", message: "บัญชีหลังบ้านต้องเปิดใช้ MFA ก่อน" });
    if (!req.session?.mfa)
        return res.status(403).json({ success: false, code: "MFA_REQUIRED", mfa_required: true, message: "ต้องยืนยัน MFA" });
    next();
};

// ด่านที่สอง: ตรวจสิทธิ์รายความสามารถ เช่น requirePermission("products.edit")
export const requirePermission = (...permissions) => (req, res, next) =>
    permissions.every((p) => can(req.user?.role, p))
        ? next()
        : res.status(403).json({ success: false, code: "FORBIDDEN", message: "บทบาทของคุณไม่มีสิทธิ์ดำเนินการนี้" });

// เฉพาะแอดมิน (คงไว้เผื่อโค้ดเดิมเรียกใช้)
export const requireAdmin = (req, res, next) =>
    req.user?.role === "admin"
        ? requireBackoffice(req, res, next)
        : res.status(403).json({ success: false, code: "FORBIDDEN", message: "ไม่มีสิทธิ์เข้าถึง" });

export default requireAdmin;