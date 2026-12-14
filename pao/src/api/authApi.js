// src/api/authApi.js
// ความปลอดภัย: ใช้ httpOnly cookie ที่ backend เป็นคนตั้ง (JS อ่าน token ไม่ได้ -> กัน XSS ขโมย token)
import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "/api",
    withCredentials: true, // ส่ง/รับ cookie
    timeout: 15000,
    headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "XMLHttpRequest", // ช่วยกัน CSRF แบบพื้นฐาน
    },
    xsrfCookieName: "XSRF-TOKEN", // ถ้า backend ใช้ CSRF token (double-submit cookie)
    xsrfHeaderName: "X-XSRF-TOKEN",
});

// บัญชีถูกระงับ -> แจ้ง SessionNotifier (components/SessionNotifier.jsx) ให้แสดง popup
api.interceptors.response.use(
    (res) => res,
    (error) => {
        const d = error?.response?.data;
        if (error?.response?.status === 403 && d?.code === "ACCOUNT_SUSPENDED") {
            window.dispatchEvent(new CustomEvent("auth:suspended"));
        }
        return Promise.reject(error);
    }
);

const post = async (url, body) => (await api.post(url, body)).data;

export const loginAPI = (p) => post("/auth/login", p); // {email,password,remember}
export const registerAPI = (p) => post("/auth/register", p);
export const googleLoginAPI = (p) => post("/auth/google", p); // {credential}
export const verifyMfaAPI = (p) => post("/auth/mfa/verify", p); // {mfa_token,code,type}

// ---- MFA settings ----
export const mfaStatusAPI = async () => (await api.get("/auth/mfa/status")).data;
export const mfaSetupAPI = () => post("/auth/mfa/setup", {});
export const mfaEnableAPI = (code) => post("/auth/mfa/enable", { code });
export const mfaDisableAPI = (p) => post("/auth/mfa/disable", p); // {password, code}

// ---- Password reset ----
export const forgotPasswordAPI = (email) => post("/auth/forgot-password", { email });
export const resetPasswordAPI = (p) => post("/auth/reset-password", p); // {token, password}

// ---- Email verification ----
export const verifyEmailAPI = (token) => post("/auth/verify-email", { token });
export const resendVerificationAPI = (email) => post("/auth/resend-verification", { email });

// ให้หน้า admin ใช้ axios ตัวเดียวกัน (cookie + header ป้องกัน CSRF)
export { api };