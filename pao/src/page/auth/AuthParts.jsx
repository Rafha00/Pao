import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { Eye, EyeOff, AlertCircle, CheckCircle2, Loader2, ArrowRight } from "lucide-react";

export const HAS_GOOGLE = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

export const inputCls =
    "w-full h-11 pl-11 pr-4 bg-gray-50 border border-gray-200 rounded-xl outline-none text-sm text-gray-700 placeholder:text-gray-400 focus:bg-white focus:border-orange-400 focus:ring-4 focus:ring-orange-100 transition-all";

/* ---------- Security helpers ---------- */

// กัน Open Redirect: อนุญาตเฉพาะ path ภายในเว็บเราเท่านั้น
export function safeRedirect(path, fallback = "/dashboard") {
    if (typeof path !== "string") return fallback;
    if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return fallback;
    if (/^\/(login|register)/.test(path)) return fallback;
    return path;
}

// ไม่แสดงข้อความจาก server ตรง ๆ (กัน account enumeration / ข้อมูลหลุด)
export function getErrorMessage(err, kind = "login") {
    const s = err?.response?.status;
    if (!err?.response) return "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่";
    if (s === 429) return "ลองหลายครั้งเกินไป กรุณารอสักครู่แล้วลองใหม่";
    if (s === 423) return "บัญชีถูกล็อกชั่วคราว กรุณาลองใหม่ภายหลัง";
    if (kind === "login" && (s === 400 || s === 401 || s === 403 || s === 404))
        return "อีเมลหรือรหัสผ่านไม่ถูกต้อง";
    if (kind === "google" && s >= 400 && s < 500) return "เข้าสู่ระบบด้วย Google ไม่สำเร็จ";
    if (s === 400 || s === 422) return "ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง";
    return "เกิดข้อผิดพลาด กรุณาลองใหม่ภายหลัง";
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const cleanPhone = (v) => v.replace(/[\s-]/g, "");
export const PHONE_RE = /^0\d{9}$/;

// เก็บเฉพาะข้อมูลที่ไม่ละเอียดอ่อน (ไม่เก็บ token)
export function saveUser(user) {
    try {
        const { id, full_name, role } = user || {};
        localStorage.setItem("user", JSON.stringify({ id, full_name, role }));
    } catch {
        /* ignore */
    }
}

/* ---------- UI ---------- */

export function Alert({ type = "error", children }) {
    const ok = type === "success";
    const Icon = ok ? CheckCircle2 : AlertCircle;
    return (
        <div
            role={ok ? "status" : "alert"}
            className={`flex items-start gap-3 p-3.5 mb-4 rounded-xl border text-sm ${
                ok ? "bg-green-50 border-green-100 text-green-700" : "bg-red-50 border-red-100 text-red-600"
            }`}
        >
            <Icon size={18} className="shrink-0 mt-0.5" />
            <p>{children}</p>
        </div>
    );
}

export function Field({ id, label, icon: Icon, children, hint }) {
    return (
        <div>
            <label htmlFor={id} className="block text-sm font-semibold text-gray-700 mb-1.5">
                {label}
            </label>
            <div className="relative">
                <Icon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                {children}
            </div>
            {hint && <p className="text-xs text-gray-400 mt-1.5">{hint}</p>}
        </div>
    );
}

export function PasswordInput({ id, value, onChange, autoComplete, placeholder = "กรอกรหัสผ่าน", minLength = 1 }) {
    const [show, setShow] = useState(false);
    return (
        <>
            <input
                id={id}
                name={id}
                type={show ? "text" : "password"}
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                required
                minLength={minLength}
                maxLength={72}
                autoComplete={autoComplete}
                className={`${inputCls} pr-11`}
            />
            <button
                type="button"
                onClick={() => setShow((s) => !s)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-orange-500 transition"
                aria-label={show ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
            >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
        </>
    );
}

export function SubmitButton({ loading, children }) {
    return (
        <button
            type="submit"
            disabled={loading}
            className="w-full h-12 flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-semibold text-sm shadow-lg shadow-orange-200 transition-all disabled:opacity-60 disabled:cursor-not-allowed disabled:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-200"
        >
            {loading ? (
                <>
                    <Loader2 size={19} className="animate-spin" />
                    กำลังดำเนินการ...
                </>
            ) : (
                <>
                    {children}
                    <ArrowRight size={18} />
                </>
            )}
        </button>
    );
}

export function GoogleSection({ onCredential, onError, disabled , text = "continue_with"}) {
    if (!HAS_GOOGLE) return null;
    return (
        <>
            <div className="flex items-center gap-3 my-4 text-xs text-gray-400">
                <span className="h-px flex-1 bg-gray-200" />
                หรือ
                <span className="h-px flex-1 bg-gray-200" />
            </div>
            <div className={`flex justify-center ${disabled ? "pointer-events-none opacity-60" : ""}`}>
                <GoogleLogin
                    onSuccess={(res) => res?.credential && onCredential(res.credential)}
                    onError={onError}
                    text={text}
                    shape="pill"
                    width="340"
                    locale="th"
                />
            </div>
        </>
    );
}