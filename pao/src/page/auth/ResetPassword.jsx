import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Lock, KeyRound, Check, AlertCircle, ArrowLeft } from "lucide-react";

import { resetPasswordAPI } from "../../api/authApi";
import { Alert, Field, PasswordInput, SubmitButton, getErrorMessage } from "./AuthParts";

const MIN_PW = 10;

function strength(pw) {
    let s = 0;
    if (pw.length >= MIN_PW) s++;
    if (pw.length >= 14) s++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
    if (/\d/.test(pw)) s++;
    if (/[^A-Za-z0-9]/.test(pw)) s++;
    return Math.min(s, 4);
}
const LEVELS = [
    { t: "อ่อนมาก", c: "bg-red-400", tc: "text-red-500" },
    { t: "อ่อน", c: "bg-orange-400", tc: "text-orange-500" },
    { t: "พอใช้", c: "bg-yellow-400", tc: "text-yellow-600" },
    { t: "ดี", c: "bg-green-400", tc: "text-green-600" },
    { t: "แข็งแรง", c: "bg-green-600", tc: "text-green-700" },
];

function Rule({ ok, children }) {
    return (
        <li className={`flex items-center gap-2 text-xs transition-colors ${ok ? "text-green-600" : "text-gray-400"}`}>
            <span
                className={`w-4 h-4 shrink-0 rounded-full border flex items-center justify-center transition-all ${
                    ok ? "bg-green-500 border-green-500 text-white scale-110" : "border-gray-300"
                }`}
            >
                {ok && <Check size={10} strokeWidth={3.5} />}
            </span>
            {children}
        </li>
    );
}

export default function ResetPassword() {
    const navigate = useNavigate();

    // token อยู่ใน fragment (#token=...) ไม่ถูกส่งไป server หรือ Referer
    const [token] = useState(() => {
        const m = /^#token=([A-Za-z0-9_-]{43})$/.exec(window.location.hash);
        return m ? m[1] : "";
    });
    // ลบ token ออกจาก URL ทันที ไม่ให้ค้างในแถบที่อยู่และประวัติเบราว์เซอร์
    useEffect(() => {
        if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
    }, []);

    const [form, setForm] = useState({ password: "", confirm: "" });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [badLink, setBadLink] = useState(!token);
    const busy = useRef(false);

    const pw = form.password;
    const score = useMemo(() => strength(pw), [pw]);
    const rules = useMemo(
        () => ({
            len: pw.length >= MIN_PW,
            mix: /[a-z]/.test(pw) && /[A-Z]/.test(pw),
            num: /\d/.test(pw),
            sym: /[^A-Za-z0-9]/.test(pw),
        }),
        [pw]
    );
    const matchState = !form.confirm ? null : form.confirm === pw;

    const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

    const submit = async (e) => {
        e.preventDefault();
        if (busy.current) return;
        if (pw.length < MIN_PW) return setError(`รหัสผ่านต้องมีอย่างน้อย ${MIN_PW} ตัวอักษร`);
        if (score < 2) return setError("รหัสผ่านคาดเดาง่ายเกินไป ลองใช้ตัวพิมพ์เล็ก-ใหญ่ ตัวเลข หรือให้ยาวขึ้น");
        if (pw !== form.confirm) return setError("รหัสผ่านทั้งสองช่องไม่ตรงกัน");

        busy.current = true;
        setLoading(true);
        setError("");
        try {
            await resetPasswordAPI({ token, password: pw });
            navigate("/login", { replace: true, state: { passwordReset: true } });
        } catch (err) {
            if (err?.response?.data?.code === "INVALID_TOKEN") setBadLink(true);
            else {
                setError(getErrorMessage(err, "reset"));
                setForm({ password: "", confirm: "" });
            }
        } finally {
            busy.current = false;
            setLoading(false);
        }
    };

    /* ---------------- ลิงก์ไม่ถูกต้อง / หมดอายุ ---------------- */
    if (badLink) {
        return (
            <div className="text-center">
                <div className="relative w-20 h-20 mx-auto mb-5">
                    <span className="absolute inset-0 rounded-full bg-red-100/70" aria-hidden="true" />
                    <span className="relative flex w-20 h-20 items-center justify-center rounded-full bg-gradient-to-br from-red-100 to-red-50 text-red-500 ring-8 ring-red-50">
                        <AlertCircle size={34} />
                    </span>
                </div>
                <h2 className="text-2xl font-bold text-gray-800 mb-2">ลิงก์ไม่ถูกต้องหรือหมดอายุ</h2>
                <p className="text-sm text-gray-500 leading-6 mb-6">
                    ลิงก์ตั้งรหัสผ่านใช้ได้ครั้งเดียวและมีอายุ 30 นาที
                    <br />
                    กรุณาขอลิงก์ใหม่อีกครั้ง
                </p>
                <Link
                    to="/forgot-password"
                    className="inline-flex items-center justify-center w-full h-12 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white text-sm font-semibold shadow-lg shadow-orange-200 transition"
                >
                    ขอลิงก์ใหม่
                </Link>
                <Link to="/login" className="inline-flex items-center gap-1.5 mt-5 text-sm text-orange-500 font-semibold hover:text-orange-600">
                    <ArrowLeft size={16} /> กลับไปเข้าสู่ระบบ
                </Link>
            </div>
        );
    }

    /* ---------------- ฟอร์มตั้งรหัสผ่านใหม่ ---------------- */
    return (
        <div>
            <div className="w-14 h-14 mb-5 rounded-2xl bg-gradient-to-br from-orange-100 to-orange-50 text-orange-600 flex items-center justify-center ring-1 ring-orange-100 shadow-sm">
                <KeyRound size={26} />
            </div>

            <p className="text-orange-500 text-xs font-bold tracking-[3px] mb-2">NEW PASSWORD</p>
            <h2 className="text-3xl font-bold text-gray-800 mb-2">ตั้งรหัสผ่านใหม่</h2>
            <p className="text-gray-400 text-sm leading-6 mb-5">
                เลือกรหัสผ่านที่คาดเดายาก และไม่ซ้ำกับที่ใช้ที่อื่น
            </p>

            {error && <Alert>{error}</Alert>}

            <form onSubmit={submit} className="space-y-4" noValidate>
                <div>
                    <Field id="password" label="รหัสผ่านใหม่" icon={Lock}>
                        <PasswordInput
                            id="password" value={pw} onChange={handleChange}
                            autoComplete="new-password" placeholder={`อย่างน้อย ${MIN_PW} ตัวอักษร`}
                        />
                    </Field>

                    <div className="mt-3 rounded-xl bg-gray-50 border border-gray-100 p-3" aria-live="polite">
                        <div className="flex items-center gap-1.5">
                            {[0, 1, 2, 3].map((i) => (
                                <span
                                    key={i}
                                    className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                                        pw && i < score ? LEVELS[score].c : "bg-gray-200"
                                    }`}
                                />
                            ))}
                            <span className={`ml-2 text-xs font-semibold w-14 text-right ${pw ? LEVELS[score].tc : "text-gray-300"}`}>
                                {pw ? LEVELS[score].t : "—"}
                            </span>
                        </div>
                        <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 mt-3">
                            <Rule ok={rules.len}>อย่างน้อย {MIN_PW} ตัว</Rule>
                            <Rule ok={rules.mix}>ตัวพิมพ์เล็กและใหญ่</Rule>
                            <Rule ok={rules.num}>มีตัวเลข</Rule>
                            <Rule ok={rules.sym}>มีอักขระพิเศษ</Rule>
                        </ul>
                    </div>
                </div>

                <div>
                    <Field id="confirm" label="ยืนยันรหัสผ่านใหม่" icon={Lock}>
                        <PasswordInput
                            id="confirm" value={form.confirm} onChange={handleChange}
                            autoComplete="new-password" placeholder="กรอกอีกครั้ง"
                        />
                    </Field>
                    {matchState !== null && (
                        <p
                            className={`mt-1.5 flex items-center gap-1.5 text-xs font-medium ${
                                matchState ? "text-green-600" : "text-red-500"
                            }`}
                            aria-live="polite"
                        >
                            {matchState ? <Check size={13} strokeWidth={3} /> : <AlertCircle size={13} />}
                            {matchState ? "รหัสผ่านตรงกัน" : "รหัสผ่านยังไม่ตรงกัน"}
                        </p>
                    )}
                </div>

                <SubmitButton loading={loading}>บันทึกรหัสผ่านใหม่</SubmitButton>
            </form>
        </div>
    );
}