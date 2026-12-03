import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, User, Phone } from "lucide-react";

import { registerAPI, googleLoginAPI } from "../../api/authApi";
import {
    Alert, Field, PasswordInput, SubmitButton, GoogleSection,
    inputCls, EMAIL_RE, PHONE_RE, cleanPhone, getErrorMessage, saveUser,
} from "./AuthParts";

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
    { t: "อ่อนมาก", c: "bg-red-400" },
    { t: "อ่อน", c: "bg-orange-400" },
    { t: "พอใช้", c: "bg-yellow-400" },
    { t: "ดี", c: "bg-green-400" },
    { t: "แข็งแรง", c: "bg-green-600" },
];

export default function Register() {
    const navigate = useNavigate();
    const [form, setForm] = useState({
        full_name: "", phone: "", email: "", password: "", confirm: "", terms: false,
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const busy = useRef(false);

    const score = useMemo(() => strength(form.password), [form.password]);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setForm((p) => ({ ...p, [name]: type === "checkbox" ? checked : value }));
    };

    const validate = () => {
        const name = form.full_name.trim();
        if (name.length < 2 || name.length > 100) return "กรุณากรอกชื่อ-นามสกุล (2–100 ตัวอักษร)";
        if (!PHONE_RE.test(cleanPhone(form.phone))) return "เบอร์โทรศัพท์ต้องเป็นตัวเลข 10 หลัก เช่น 0812345678";
        if (!EMAIL_RE.test(form.email.trim())) return "รูปแบบอีเมลไม่ถูกต้อง";
        if (form.password.length < MIN_PW) return `รหัสผ่านต้องมีอย่างน้อย ${MIN_PW} ตัวอักษร`;
        if (score < 2) return "รหัสผ่านคาดเดาง่ายเกินไป ลองใช้ตัวพิมพ์เล็ก-ใหญ่ ตัวเลข หรือให้ยาวขึ้น";
        if (form.password !== form.confirm) return "รหัสผ่านทั้งสองช่องไม่ตรงกัน";
        if (!form.terms) return "กรุณายอมรับเงื่อนไขการใช้งาน";
        return "";
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (busy.current) return;
        const msg = validate();
        if (msg) return setError(msg);

        busy.current = true;
        setLoading(true);
        setError("");
        try {
            await registerAPI({
                full_name: form.full_name.trim(),
                email: form.email.trim().toLowerCase(),
                phone: cleanPhone(form.phone),
                password: form.password,
                terms_accepted: true,
            });
            navigate("/login", { state: { registered: true } });
        } catch (err) {
            // 409 (อีเมลซ้ำ) ปฏิบัติเหมือนสำเร็จ เพื่อไม่เปิดเผยว่าอีเมลนี้มีในระบบ
            if (err?.response?.status === 409) {
                navigate("/login", { state: { registered: true } });
                return;
            }
            setError(getErrorMessage(err, "register"));
            setForm((p) => ({ ...p, password: "", confirm: "" }));
        } finally {
            busy.current = false;
            setLoading(false);
        }
    };

    const handleGoogle = async (credential) => {
        if (busy.current) return;
        busy.current = true;
        setLoading(true);
        setError("");
        try {
            const result = await googleLoginAPI({ credential });
            if (result?.mfa_required && typeof result.mfa_token === "string") {
                navigate("/login", { replace: true, state: { mfaToken: result.mfa_token } });
                return;
            }
            if (!result?.user) throw new Error("invalid");
            saveUser(result.user);
            navigate("/dashboard", { replace: true });
        } catch (err) {
            setError(getErrorMessage(err, "google"));
        } finally {
            busy.current = false;
            setLoading(false);
        }
    };

    return (
        <div>
            <p className="text-orange-500 text-xs font-bold tracking-[3px] mb-2">JOIN OUR FAMILY</p>
            <h2 className="text-3xl font-bold text-gray-800 mb-2">สร้างบัญชีใหม่</h2>
            <p className="text-gray-400 text-sm mb-4">สมัครสมาชิกเพื่อเริ่มต้นความอร่อยไปกับเรา</p>

            {error && <Alert>{error}</Alert>}

            <form onSubmit={handleSubmit} className="space-y-3" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field id="full_name" label="ชื่อ - นามสกุล" icon={User}>
                    <input
                        id="full_name" name="full_name" type="text" value={form.full_name}
                        onChange={handleChange} placeholder="กรอกชื่อและนามสกุล" required
                        maxLength={100} autoComplete="name" className={inputCls}
                    />
                </Field>

                <Field id="phone" label="เบอร์โทรศัพท์" icon={Phone}>
                    <input
                        id="phone" name="phone" type="tel" value={form.phone} onChange={handleChange}
                        placeholder="08X-XXX-XXXX" required maxLength={13} autoComplete="tel"
                        inputMode="tel" className={inputCls}
                    />
                </Field>
                </div>

                <Field id="email" label="อีเมล" icon={Mail}>
                    <input
                        id="email" name="email" type="email" value={form.email} onChange={handleChange}
                        placeholder="example@email.com" required maxLength={254}
                        autoComplete="email" className={inputCls}
                    />
                </Field>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                <div>
                    <Field id="password" label="รหัสผ่าน" icon={Lock}>
                        <PasswordInput
                            id="password" value={form.password} onChange={handleChange}
                            autoComplete="new-password" placeholder={`อย่างน้อย ${MIN_PW} ตัว`}
                        />
                    </Field>
                    {form.password && (
                        <div className="mt-2" aria-live="polite">
                            <div className="flex gap-1">
                                {[0, 1, 2, 3].map((i) => (
                                    <span
                                        key={i}
                                        className={`h-1.5 flex-1 rounded-full transition-colors ${
                                            i < score ? LEVELS[score].c : "bg-gray-200"
                                        }`}
                                    />
                                ))}
                            </div>
                            <p className="text-xs text-gray-400 mt-1">ความแข็งแรง: {LEVELS[score].t}</p>
                        </div>
                    )}
                </div>

                <Field id="confirm" label="ยืนยันรหัสผ่าน" icon={Lock}>
                    <PasswordInput
                        id="confirm" value={form.confirm} onChange={handleChange}
                        autoComplete="new-password" placeholder="กรอกอีกครั้ง"
                    />
                </Field>
                </div>

                <label className="flex items-start gap-2 text-xs text-gray-500 leading-5 cursor-pointer">
                    <input
                        type="checkbox" name="terms" checked={form.terms} onChange={handleChange}
                        className="w-4 h-4 mt-0.5 accent-orange-500 shrink-0"
                    />
                    <span>ฉันยอมรับเงื่อนไขการใช้งานและนโยบายความเป็นส่วนตัว</span>
                </label>

                <SubmitButton loading={loading}>สมัครสมาชิก</SubmitButton>
            </form>

           <GoogleSection
                text="signup_with"
                disabled={loading}
                onCredential={handleGoogle}
                onError={() => setError("สมัครด้วย Google ไม่สำเร็จ")}
            />

            <p className="text-center text-sm text-gray-400 mt-5">
                มีบัญชีอยู่แล้ว?
                <Link to="/login" className="ml-2 text-orange-500 font-semibold hover:text-orange-600">
                    เข้าสู่ระบบ
                </Link>
            </p>
        </div>
    );
}