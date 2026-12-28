import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Mail, Lock } from "lucide-react";

import { loginAPI, googleLoginAPI } from "../../api/authApi";
import MfaForm from "./MfaForm";
import AuthPopup from "./AuthPopup";
import UnverifiedNotice from "./UnverifiedNotice";
import NoticeModal from "../../components/NoticeModal";
import {
    Alert, Field, PasswordInput, SubmitButton, GoogleSection,
    inputCls, EMAIL_RE, getErrorMessage, safeRedirect, saveUser,
} from "./AuthParts";

export default function Login() {
    const navigate = useNavigate();
    const location = useLocation();
    const redirectTo = safeRedirect(location.state?.from?.pathname, "/products");

    const [form, setForm] = useState({ email: "", password: "", remember: false });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success] = useState(
        location.state?.passwordReset
            ? "ตั้งรหัสผ่านใหม่สำเร็จ กรุณาเข้าสู่ระบบด้วยรหัสผ่านใหม่"
            : location.state?.registered
            ? "สมัครสมาชิกแล้ว กรุณาตรวจสอบอีเมลและกดลิงก์ยืนยัน จากนั้นจึงเข้าสู่ระบบ"
            : ""
    );
    const [unverified, setUnverified] = useState(false);
    const [mfaToken, setMfaToken] = useState(location.state?.mfaToken ?? null);
    const [popup, setPopup] = useState(null);
    const [welcome, setWelcome] = useState(null); // popup เข้าสู่ระบบสำเร็จ
    const lockUntil = useRef(0);
    const busy = useRef(false);
    const wentRef = useRef(false);

    const closePopup = useCallback(() => setPopup(null), []);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setForm((p) => ({ ...p, [name]: type === "checkbox" ? checked : value }));
    };

    // แสดง popup ล็อกบัญชี พร้อมนับถอยหลัง
    const showLocked = (d = {}) => {
        const seconds = Number(d.retry_after_seconds) > 0 ? Math.min(Number(d.retry_after_seconds), 86400) : 900;
        lockUntil.current = Date.now() + seconds * 1000;
        setPopup({
            id: Date.now(),
            type: "locked",
            seconds,
            maxAttempts: d.max_attempts,
            lockMinutes: d.lock_minutes,
        });
    };

    const showFailure = (err, kind) => {
        const s = err?.response?.status;
        const d = err?.response?.data || {};

        // บัญชีถูกระงับ: popup แสดงโดย SessionNotifier (ผ่าน axios interceptor) จึงไม่ต้องแสดงข้อผิดพลาดซ้ำ
        if (s === 403 && d.code === "ACCOUNT_SUSPENDED") {
            setForm((p) => ({ ...p, password: "" }));
            return;
        }
        // รหัสผ่านถูกแต่ยังไม่ได้ยืนยันอีเมล
        if (s === 403 && d.code === "EMAIL_NOT_VERIFIED") {
            setUnverified(true);
            setForm((p) => ({ ...p, password: "" }));
            return;
        }
        if ((s === 429 || s === 423) && d.code === "LOCKED") {
            setForm((p) => ({ ...p, password: "" }));
            return showLocked(d);
        }
        if (s === 401 && Number.isInteger(d.attempts_left) && d.attempts_left > 0 && d.attempts_left <= 2) {
            setPopup({ id: Date.now(), type: "warning", attemptsLeft: d.attempts_left, lockMinutes: d.lock_minutes });
        }
        setError(getErrorMessage(err, kind)); // ใช้ข้อความที่กำหนดฝั่ง client เท่านั้น
    };

    // ตรวจผลลัพธ์จาก login / google: ต้อง MFA หรือสำเร็จ
    const handleResult = (result) => {
        if (result?.mfa_required && typeof result.mfa_token === "string") {
            setForm((p) => ({ ...p, password: "" }));
            setMfaToken(result.mfa_token);
            return;
        }
        finish(result);
    };

    const finish = (result) => {
        if (!result?.user) {
            setError("เกิดข้อผิดพลาด กรุณาลองใหม่ภายหลัง");
            return;
        }
        saveUser(result.user);
        // แอดมินที่ไม่ได้ถูกเด้งมาจากหน้าอื่น ไปหลังบ้านเลย
        const dest = ["admin", "manager", "staff"].includes(result.user.role) && !location.state?.from ? "/admin" : redirectTo;
        setWelcome({ name: String(result.user.full_name || "").slice(0, 100), dest });
    };

    const go = (dest) => {
        if (wentRef.current) return; // กันนำทางซ้ำ (ปุ่ม + ตัวนับเวลาปิดเอง)
        wentRef.current = true;
        navigate(dest, { replace: true });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (busy.current) return;

        // ยังอยู่ในช่วงล็อก: เปิด popup เดิมแทนการยิง request
        const remaining = Math.ceil((lockUntil.current - Date.now()) / 1000);
        if (remaining > 0) return showLocked({ retry_after_seconds: remaining });

        const email = form.email.trim().toLowerCase();
        if (!EMAIL_RE.test(email)) return setError("รูปแบบอีเมลไม่ถูกต้อง");
        if (!form.password) return setError("กรุณากรอกรหัสผ่าน");

        busy.current = true;
        setLoading(true);
        setError("");
        setUnverified(false);
        try {
            handleResult(await loginAPI({ email, password: form.password, remember: form.remember }));
        } catch (err) {
            showFailure(err, "login");
            setForm((p) => ({ ...p, password: "" })); // ล้างรหัสผ่านเมื่อพลาด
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
        setUnverified(false);
        try {
            handleResult(await googleLoginAPI({ credential })); // backend ต้องตรวจสอบ ID token เอง
        } catch (err) {
            showFailure(err, "google");
        } finally {
            busy.current = false;
            setLoading(false);
        }
    };

    // ล้าง token ออกจาก history ทันที ไม่ให้ค้างอยู่หลังรีเฟรช
    useEffect(() => {
        if (location.state?.mfaToken) navigate(location.pathname, { replace: true, state: null });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const welcomeModal = welcome ? (
        <NoticeModal
            type="success"
            title="เข้าสู่ระบบสำเร็จ"
            message={welcome.name ? `ยินดีต้อนรับ ${welcome.name}` : "ยินดีต้อนรับกลับมา"}
            confirmLabel="ไปต่อ"
            autoCloseMs={1800}
            onConfirm={() => go(welcome.dest)}
        />
    ) : null;

    if (mfaToken) {
        return (
            <>
                <MfaForm
                    mfaToken={mfaToken}
                    onSuccess={finish}
                    onBack={() => setMfaToken(null)}
                    onExpired={(msg, data) => {
                        setMfaToken(null);
                        if (data?.code === "LOCKED") showLocked(data);
                        else setError(msg);
                    }}
                />
                {popup && <AuthPopup key={popup.id} popup={popup} onClose={closePopup} />}
                {welcomeModal}
            </>
        );
    }

    return (
        <div>
            <p className="text-orange-500 text-xs font-bold tracking-[3px] mb-2">WELCOME BACK</p>
            <h2 className="text-3xl font-bold text-gray-800 mb-2">ยินดีต้อนรับกลับมา</h2>
            <p className="text-gray-400 text-sm mb-6">เข้าสู่ระบบเพื่อสั่งซื้อสินค้าของคุณ</p>

            {success && <Alert type="success">{success}</Alert>}
            {error && <Alert>{error}</Alert>}
            {unverified && <UnverifiedNotice email={form.email} />}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <Field id="email" label="อีเมล" icon={Mail}>
                    <input
                        id="email" name="email" type="email" value={form.email} onChange={handleChange}
                        placeholder="example@email.com" required maxLength={254}
                        autoComplete="username" className={inputCls}
                    />
                </Field>

                <Field id="password" label="รหัสผ่าน" icon={Lock}>
                    <PasswordInput
                        id="password" value={form.password} onChange={handleChange}
                        autoComplete="current-password"
                    />
                </Field>

                <div className="flex items-center justify-between text-sm">
                    <label className="flex items-center gap-2 text-gray-500 cursor-pointer">
                        <input
                            type="checkbox" name="remember" checked={form.remember} onChange={handleChange}
                            className="w-4 h-4 accent-orange-500 rounded"
                        />
                        จดจำฉันไว้
                    </label>
                    <Link to="/forgot-password" className="text-orange-500 hover:text-orange-600 font-medium">
                        ลืมรหัสผ่าน?
                    </Link>
                </div>

                <SubmitButton loading={loading}>เข้าสู่ระบบ</SubmitButton>
            </form>

            <GoogleSection
                disabled={loading}
                onCredential={handleGoogle}
                onError={() => setError("เข้าสู่ระบบด้วย Google ไม่สำเร็จ")}
            />

            <p className="text-center text-sm text-gray-400 mt-6">
                ยังไม่มีบัญชีใช่ไหม?
                <Link to="/register" state={location.state} className="ml-2 text-orange-500 font-semibold hover:text-orange-600">
                    สมัครสมาชิก
                </Link>
            </p>

            {popup && <AuthPopup key={popup.id} popup={popup} onClose={closePopup} />}
            {welcomeModal}
        </div>
    );
}