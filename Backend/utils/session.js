import jwt from "jsonwebtoken";

export const COOKIE = "access_token";
const isProd = () => process.env.NODE_ENV === "production";
// ใช้ secret แยกสำหรับ mfa_token เพื่อไม่ให้ถูกนำไปใช้เป็น session token ได้
const mfaSecret = () => process.env.JWT_MFA_SECRET || `${process.env.JWT_SECRET}:mfa`;

export const publicUser = (u) => ({
    id: u.id,
    full_name: u.full_name,
    role: u.role,
    mfa_enabled: u.mfa_enabled,
});

export const signMfaToken = (userId, remember = false) =>
    jwt.sign({ sub: userId, purpose: "mfa", remember: !!remember }, mfaSecret(), { expiresIn: "5m" });

export const verifyMfaToken = (token) => {
    const p = jwt.verify(token, mfaSecret());
    if (p.purpose !== "mfa") throw new Error("bad token");
    return p;
};

// ออก session cookie (httpOnly) หลัง login สำเร็จ
export const setAuthCookie = (res, user, { remember = false, mfa = false } = {}) => {
    const token = jwt.sign({ id: user.id, role: user.role, mfa }, process.env.JWT_SECRET, {
        expiresIn: remember ? "30d" : "12h",
    });
    res.cookie(COOKIE, token, {
        httpOnly: true,
        secure: isProd(),
        sameSite: "lax",
        path: "/",
        ...(remember ? { maxAge: 30 * 24 * 3600 * 1000 } : {}),
    });
};

export const clearAuthCookie = (res) =>
    res.clearCookie(COOKIE, { httpOnly: true, secure: isProd(), sameSite: "lax", path: "/" });

// ใช้ใน login / google หลังตรวจรหัสผ่านผ่านแล้ว
export const finishLogin = (res, user, { remember = false } = {}) => {
    if (user.mfa_enabled) {
        return res.json({ mfa_required: true, mfa_token: signMfaToken(user.id, remember) });
    }
    setAuthCookie(res, user, { remember, mfa: false });
    return res.json({ user: publicUser(user) });
};