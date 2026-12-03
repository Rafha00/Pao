import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, MailCheck, AlertCircle, ArrowLeft, Mail } from "lucide-react";

import { verifyEmailAPI, resendVerificationAPI } from "../../api/authApi";
import { Alert, Field, SubmitButton, inputCls, EMAIL_RE, getErrorMessage } from "./AuthParts";

export default function VerifyEmail() {
    // token อยู่ใน fragment (#token=...) ไม่ถูกส่งไป server หรือ Referer
    const [token] = useState(() => {
        const m = /^#token=([A-Za-z0-9_-]{43})$/.exec(window.location.hash);
        return m ? m[1] : "";
    });
    const [status, setStatus] = useState(token ? "loading" : "bad"); // loading | ok | bad | error
    const started = useRef(false);

    const [email, setEmail] = useState("");
    const [sending, setSending] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    const run = async () => {
        setStatus("loading");
        try {
            await verifyEmailAPI(token);
            setStatus("ok");
        } catch (err) {
            setStatus(err?.response?.data?.code === "INVALID_TOKEN" ? "bad" : "error");
        }
    };

    useEffect(() => {
        if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
        if (!token || started.current) return; // กัน StrictMode เรียกซ้ำ ซึ่งจะทำให้ token ถูกใช้สองรอบ
        started.current = true;
        run();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const resend = async (e) => {
        e.preventDefault();
        const value = email.trim().toLowerCase();
        if (!EMAIL_RE.test(value)) return setError("รูปแบบอีเมลไม่ถูกต้อง");
        setSending(true);
        setError("");
        try {
            await resendVerificationAPI(value);
            setNotice("หากอีเมลนี้ยังไม่ได้ยืนยัน เราได้ส่งลิงก์ใหม่ไปให้แล้ว กรุณาตรวจสอบกล่องจดหมาย");
        } catch (err) {
            setError(getErrorMessage(err, "resend"));
        } finally {
            setSending(false);
        }
    };

    if (status === "loading") {
        return (
            <div className="text-center py-10">
                <Loader2 size={40} className="mx-auto animate-spin text-orange-500" />
                <p className="mt-5 text-gray-500">กำลังยืนยันอีเมลของคุณ...</p>
            </div>
        );
    }

    if (status === "ok") {
        return (
            <div className="text-center">
                <div className="w-20 h-20 mx-auto mb-5 flex items-center justify-center rounded-full bg-gradient-to-br from-green-100 to-emerald-50 text-green-600 ring-8 ring-green-50">
                    <MailCheck size={34} />
                </div>
                <h2 className="text-2xl font-bold text-gray-800 mb-2">ยืนยันอีเมลสำเร็จ</h2>
                <p className="text-sm text-gray-500 leading-6 mb-6">บัญชีของคุณพร้อมใช้งานแล้ว เข้าสู่ระบบเพื่อเริ่มสั่งซื้อได้เลย</p>
                <Link
                    to="/login"
                    className="inline-flex items-center justify-center w-full h-12 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white text-sm font-semibold shadow-lg shadow-orange-200 transition"
                >
                    เข้าสู่ระบบ
                </Link>
            </div>
        );
    }

    if (status === "error") {
        return (
            <div className="text-center">
                <div className="w-20 h-20 mx-auto mb-5 flex items-center justify-center rounded-full bg-orange-100 text-orange-500 ring-8 ring-orange-50">
                    <AlertCircle size={34} />
                </div>
                <h2 className="text-2xl font-bold text-gray-800 mb-2">ยืนยันไม่สำเร็จ</h2>
                <p className="text-sm text-gray-500 leading-6 mb-6">เซิร์ฟเวอร์ขัดข้องชั่วคราว ลิงก์ของคุณยังไม่ถูกใช้ ลองอีกครั้งได้เลย</p>
                <button
                    onClick={run}
                    className="w-full h-12 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 text-white text-sm font-semibold"
                >
                    ลองอีกครั้ง
                </button>
            </div>
        );
    }

    // bad: ลิงก์ไม่ถูกต้อง/หมดอายุ -> ขอลิงก์ใหม่
    return (
        <div>
            <div className="text-center">
                <div className="w-20 h-20 mx-auto mb-5 flex items-center justify-center rounded-full bg-gradient-to-br from-red-100 to-red-50 text-red-500 ring-8 ring-red-50">
                    <AlertCircle size={34} />
                </div>
                <h2 className="text-2xl font-bold text-gray-800 mb-2">ลิงก์ไม่ถูกต้องหรือหมดอายุ</h2>
                <p className="text-sm text-gray-500 leading-6 mb-6">กรอกอีเมลที่ใช้สมัคร เพื่อรับลิงก์ยืนยันฉบับใหม่</p>
            </div>

            {notice && <Alert type="success">{notice}</Alert>}
            {error && <Alert>{error}</Alert>}

            <form onSubmit={resend} className="space-y-4" noValidate>
                <Field id="email" label="อีเมล" icon={Mail}>
                    <input
                        id="email" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                        placeholder="example@email.com" maxLength={254} autoComplete="email" className={inputCls}
                    />
                </Field>
                <SubmitButton loading={sending}>ส่งลิงก์ยืนยันใหม่</SubmitButton>
            </form>

            <p className="text-center mt-6">
                <Link to="/login" className="inline-flex items-center gap-1.5 text-sm text-orange-500 font-semibold hover:text-orange-600">
                    <ArrowLeft size={16} /> กลับไปเข้าสู่ระบบ
                </Link>
            </p>
        </div>
    );
}