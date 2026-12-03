import supabase from "../config/supabase.js";

// บันทึกการกระทำของแอดมิน ห้ามใส่ข้อมูลลับ (รหัสผ่าน, token) ลงใน meta
export async function logAudit(req, action, targetUserId = null, meta = {}) {
    const { error } = await supabase.from("audit_logs").insert({
        actor_id: req.user.id,
        action,
        target_user_id: targetUserId,
        meta,
        ip: req.ip || null,
    });
    if (error) console.error("AUDIT LOG FAILED:", action, error.message);
}