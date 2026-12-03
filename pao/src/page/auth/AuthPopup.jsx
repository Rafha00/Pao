import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Lock, AlertTriangle } from "lucide-react";

const css = `
@keyframes auth-pop-in{from{opacity:0;transform:translateY(12px) scale(.96)}to{opacity:1;transform:none}}
@keyframes auth-pop-bg{from{opacity:0}to{opacity:1}}
.auth-pop{animation:auth-pop-in .28s cubic-bezier(.22,1,.36,1) both}
.auth-pop-bg{animation:auth-pop-bg .2s ease both}
@media (prefers-reduced-motion:reduce){.auth-pop,.auth-pop-bg{animation:none}}
`;

const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const num = (v, d) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.min(Number(v), 86400) : d);

// popup = { type: "locked" | "warning", seconds?, attemptsLeft?, maxAttempts?, lockMinutes? }
// แสดงเฉพาะตัวเลขที่ผ่านการตรวจแล้ว ไม่แสดงข้อความดิบจาก server
export default function AuthPopup({ popup, onClose }) {
    const isLock = popup.type === "locked";
    const seconds = num(popup.seconds, 900);
    const maxAttempts = num(popup.maxAttempts, 5);
    const lockMinutes = num(popup.lockMinutes, 15);

    const endAt = useRef(Date.now() + seconds * 1000);
    const [left, setLeft] = useState(seconds);
    const btnRef = useRef(null);

    useEffect(() => {
        if (!isLock) return;
        const t = setInterval(() => {
            const s = Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000));
            setLeft(s);
            if (s === 0) clearInterval(t);
        }, 1000);
        return () => clearInterval(t);
    }, [isLock]);

    useEffect(() => {
        const prev = document.activeElement;
        btnRef.current?.focus();
        const onKey = (e) => {
            if (e.key === "Escape") onClose();
            if (e.key === "Tab") {
                e.preventDefault();
                btnRef.current?.focus(); // มีปุ่มเดียว ล็อกโฟกัสไว้ใน popup
            }
        };
        document.addEventListener("keydown", onKey);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = overflow;
            prev?.focus?.();
        };
    }, [onClose]);

    const Icon = isLock ? Lock : AlertTriangle;
    const tone = isLock ? "bg-red-100 text-red-600" : "bg-orange-100 text-orange-600";

    return createPortal(
        <div
            className="auth-pop-bg fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
            onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
            <style>{css}</style>
            <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="auth-pop-title"
                aria-describedby="auth-pop-desc"
                className="auth-pop w-full max-w-sm bg-white rounded-2xl shadow-2xl p-6 text-center"
            >
                <div className={`w-14 h-14 mx-auto mb-4 rounded-full flex items-center justify-center ${tone}`}>
                    <Icon size={28} />
                </div>

                <h3 id="auth-pop-title" className="text-lg font-bold text-gray-800 mb-2">
                    {isLock ? "บัญชีถูกล็อกชั่วคราว" : "ระวัง! กรอกรหัสผ่านผิด"}
                </h3>

                <p id="auth-pop-desc" className="text-sm text-gray-500 leading-6">
                    {isLock
                        ? `คุณกรอกรหัสผ่านผิดครบ ${maxAttempts} ครั้ง เพื่อความปลอดภัย ระบบจึงล็อกการเข้าสู่ระบบเป็นเวลา ${lockMinutes} นาที`
                        : `คุณเหลือโอกาสอีก ${Number(popup.attemptsLeft)} ครั้ง หากกรอกผิดครบ บัญชีจะถูกล็อกเป็นเวลา ${lockMinutes} นาที`}
                </p>

                {isLock && (
                    <div
                        className={`mt-4 rounded-xl py-3 text-sm font-semibold ${
                            left > 0 ? "bg-red-50 text-red-600" : "bg-green-50 text-green-700"
                        }`}
                        aria-live="polite"
                    >
                        {left > 0 ? (
                            <>
                                ลองใหม่ได้ในอีก <span className="font-mono text-base">{fmt(left)}</span>
                            </>
                        ) : (
                            "ลองเข้าสู่ระบบอีกครั้งได้แล้ว"
                        )}
                    </div>
                )}

                <button
                    ref={btnRef}
                    type="button"
                    onClick={onClose}
                    className="mt-5 w-full h-11 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white text-sm font-semibold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-200 transition"
                >
                    รับทราบ
                </button>
            </div>
        </div>,
        document.body
    );
}