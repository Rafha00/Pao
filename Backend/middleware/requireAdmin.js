// ใช้ต่อจาก authenticate: เฉพาะ admin ที่เปิด MFA และเซสชันนี้ผ่าน MFA แล้ว
// role อ่านจาก DB ทุก request (authenticate) ไม่เชื่อค่าใน token
export const requireAdmin = (req, res, next) => {
    if (req.user?.role !== "admin")
        return res.status(403).json({ success: false, code: "FORBIDDEN", message: "ไม่มีสิทธิ์เข้าถึง" });
    if (!req.user.mfa_enabled)
        return res.status(403).json({ success: false, code: "MFA_SETUP_REQUIRED", message: "แอดมินต้องเปิดใช้ MFA ก่อน" });
    if (!req.session?.mfa)
        return res.status(403).json({ success: false, code: "MFA_REQUIRED", mfa_required: true, message: "ต้องยืนยัน MFA" });
    next();
};

export default requireAdmin;