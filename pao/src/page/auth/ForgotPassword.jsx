import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowLeft, KeyRound, MailCheck, Clock, RefreshCw } from "lucide-react";

import { forgotPasswordAPI } from "../../api/authApi";
import { Alert, Field, SubmitButton, inputCls, EMAIL_RE, getErrorMessage } from "./AuthParts";

const COOLDOWN = 60;

const css = `
@keyframes fp-pop{0%{opacity:0;transform:scale(.7)}60%{transform:scale(1.06)}100%{opacity:1;transform:scale(1)}}
.fp-pop{animation:fp-pop .5s cubic-bezier(.22,1,.36,1) both}
@media (prefers-reduced-motion:reduce){.fp-pop{animation:none}}
`;

// วงแหวนนับถอยหลังของปุ่ม "ส่งอีกครั้ง"
function Ring({ left, total }) {
    const r = 9;
    const c = 2 * Math.PI * r;
    return (
        <svg width="22" height="22" viewBox="0 0 22 22" className="-rotate-90 shrink-0" aria-hidden="true">
            <circle cx="11" cy="11" r={r} fill="none" stroke="currentColor" strokeOpacity=".2" strokeWidth="2.5" />
            <circle
                cx="11" cy="11" r={r} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
                strokeDasharray={c} strokeDashoffset={c * (1 - left / total)}
                className="transition-[stroke-dashoffset] duration-1000 ease-linear"
            />
        </svg>
    );
}

const STEPS = ["เปิดอีเมล", "กดลิงก์ในอีเมล", "ตั้งรหัสผ่านใหม่"];

export default function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [sentTo, setSentTo] = useState("");
    const [cool, setCool] = useState(0);
    const busy = useRef(false);

    useEffect(() => {
        if (cool <= 0) return;
        const t = setTimeout(() => setCool((c) => c - 1), 1000);
        return () => clearTimeout(t);
    }, [cool]);

    const submit = async (e) => {
        e?.preventDefault();
        if (busy.current || cool > 0) return;
        const value = (sentTo || email).trim().toLowerCase();
        if (!EMAIL_RE.test(value)) return setError("รูปแบบอีเมลไม่ถูกต้อง");

        busy.current = true;
        setLoading(true);
        setError("");
        try {
            await forgotPasswordAPI(value);
            setSentTo(value); // ขึ้นหน้าเดียวกันเสมอ ไม่บอกว่าอีเมลมีในระบบหรือไม่
            setCool(COOLDOWN);
        } catch (err) {
            setError(getErrorMessage(err, "forgot"));
        } finally {
            busy.current = false;
            setLoading(false);
        }
    };

    /* ---------------- หลังส่งแล้ว ---------------- */
    if (sentTo) {
        return (
            <div className="text-center">
                <style>{css}</style>

                <div className="relative w-20 h-20 mx-auto mb-5">
                    <span
                        className="absolute inset-0 rounded-full bg-green-200/60 motion-safe:animate-ping"
                        style={{ animationIterationCount: 2 }}
                        aria-hidden="true"
                    />
                    <span className="fp-pop relative flex w-20 h-20 items-center justify-center rounded-full bg-gradient-to-br from-green-100 to-emerald-50 text-green-600 ring-8 ring-green-50">
                        <MailCheck size={34} />
                    </span>
                </div>

                <h2 className="text-2xl font-bold text-gray-800 mb-2">ตรวจสอบอีเมลของคุณ</h2>
                <p className="text-sm text-gray-500 leading-6">
                    หากอีเมลนี้มีบัญชีอยู่ในระบบ เราได้ส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ไปให้แล้ว
                </p>

                <div className="inline-flex max-w-full items-center gap-2 mt-3 px-3.5 py-2 rounded-full bg-gray-100 text-sm font-semibold text-gray-700">
                    <Mail size={15} className="text-gray-400 shrink-0" />
                    <span className="break-all">{sentTo}</span>
                </div>

                <ol className="grid grid-cols-3 gap-2 my-6">
                    {STEPS.map((t, i) => (
                        <li key={t} className="flex flex-col items-center gap-1.5 text-[11px] leading-4 text-gray-500">
                            <span className="w-7 h-7 rounded-full bg-orange-100 text-orange-600 font-bold text-xs flex items-center justify-center">
                                {i + 1}
                            </span>
                            {t}
                        </li>
                    ))}
                </ol>

                <button
                    type="button"
                    onClick={submit}
                    disabled={cool > 0 || loading}
                    className="w-full h-11 inline-flex items-center justify-center gap-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-60 disabled:cursor-not-allowed transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-100"
                >
                    {cool > 0 ? (
                        <>
                            <span className="text-orange-500"><Ring left={cool} total={COOLDOWN} /></span>
                            ส่งอีกครั้งได้ใน {cool} วินาที
                        </>
                    ) : (
                        <>
                            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                            ส่งอีกครั้ง
                        </>
                    )}
                </button>

                {error && <div className="mt-3 text-left"><Alert>{error}</Alert></div>}

                <p className="text-xs text-gray-400 mt-4">ไม่พบอีเมล? ลองดูในโฟลเดอร์สแปมหรือโปรโมชัน</p>

                <Link to="/login" className="inline-flex items-center gap-1.5 mt-4 text-sm text-orange-500 font-semibold hover:text-orange-600">
                    <ArrowLeft size={16} /> กลับไปเข้าสู่ระบบ
                </Link>
            </div>
        );
    }

    /* ---------------- ฟอร์มกรอกอีเมล ---------------- */
    return (
        <div>
            <div className="w-14 h-14 mb-5 rounded-2xl bg-gradient-to-br from-orange-100 to-orange-50 text-orange-600 flex items-center justify-center ring-1 ring-orange-100 shadow-sm">
                <KeyRound size={26} />
            </div>

            <p className="text-orange-500 text-xs font-bold tracking-[3px] mb-2">RESET PASSWORD</p>
            <h2 className="text-3xl font-bold text-gray-800 mb-2">ลืมรหัสผ่าน?</h2>
            <p className="text-gray-400 text-sm leading-6 mb-6">
                ไม่เป็นไร กรอกอีเมลที่ใช้สมัคร แล้วเราจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ไปให้
            </p>

            {error && <Alert>{error}</Alert>}

            <form onSubmit={submit} className="space-y-4" noValidate>
                <Field id="email" label="อีเมล" icon={Mail}>
                    <input
                        id="email" name="email" type="email" value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="example@email.com" required maxLength={254}
                        autoComplete="email" autoFocus className={inputCls}
                    />
                </Field>

                <SubmitButton loading={loading}>ส่งลิงก์ตั้งรหัสผ่านใหม่</SubmitButton>
            </form>

            <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-orange-50/70 border border-orange-100 px-3.5 py-3 text-xs leading-5 text-orange-800/80">
                <Clock size={15} className="mt-0.5 shrink-0" />
                ลิงก์ตั้งรหัสผ่านใช้ได้ 30 นาที และใช้ได้ครั้งเดียว
            </div>

            <p className="text-center text-sm mt-6">
                <Link to="/login" className="inline-flex items-center gap-1.5 text-orange-500 font-semibold hover:text-orange-600">
                    <ArrowLeft size={16} /> กลับไปเข้าสู่ระบบ
                </Link>
            </p>
        </div>
    );
}