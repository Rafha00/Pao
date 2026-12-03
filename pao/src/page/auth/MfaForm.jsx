import { useEffect, useRef, useState } from "react";
import { ShieldCheck, ArrowLeft } from "lucide-react";
import { verifyMfaAPI } from "../../api/authApi";
import { Alert, SubmitButton, getErrorMessage } from "./AuthParts";

// mfaToken เป็น token อายุสั้น (เช่น 5 นาที) ที่ backend ออกให้หลังตรวจรหัสผ่านผ่านแล้วเท่านั้น
// เก็บไว้ใน state เท่านั้น ไม่เก็บลง storage
export default function MfaForm({ mfaToken, onSuccess, onBack, onExpired }) {
    const [useRecovery, setUseRecovery] = useState(false);
    const [code, setCode] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const busy = useRef(false);
    const inputRef = useRef(null);

    useEffect(() => {
        inputRef.current?.focus();
    }, [useRecovery]);

    const submit = async (value) => {
        if (busy.current) return; // กันส่งซ้ำ
        busy.current = true;
        setLoading(true);
        setError("");
        try {
            const result = await verifyMfaAPI({
                mfa_token: mfaToken,
                code: value,
                type: useRecovery ? "recovery" : "totp",
            });
            if (!result?.user) throw new Error("invalid");
            onSuccess(result);
        } catch (err) {
            const s = err?.response?.status;
            if (s === 410 || s === 429 || s === 423) {
                onExpired(getErrorMessage(err, "mfa"), err?.response?.data); // token หมดอายุ/ถูกล็อก -> กลับไปเริ่มใหม่
                return;
            }
            setCode("");
            const left = err?.response?.data?.attempts_left;
            setError(
                s === 401 || s === 400
                    ? `รหัสยืนยันไม่ถูกต้อง${Number.isInteger(left) ? ` (เหลืออีก ${left} ครั้ง)` : ""}`
                    : getErrorMessage(err, "mfa")
            );
            inputRef.current?.focus();
        } finally {
            busy.current = false;
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        if (useRecovery) {
            setCode(e.target.value.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 24));
            return;
        }
        const v = e.target.value.replace(/\D/g, "").slice(0, 6);
        setCode(v);
        if (v.length === 6) submit(v); // ส่งอัตโนมัติเมื่อครบ 6 หลัก
    };

    const onFormSubmit = (e) => {
        e.preventDefault();
        if (useRecovery ? code.length >= 8 : code.length === 6) submit(code);
    };

    return (
        <div>
            <button
                type="button"
                onClick={onBack}
                className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-orange-500 mb-5 transition"
            >
                <ArrowLeft size={16} /> ย้อนกลับ
            </button>

            <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center mb-4">
                <ShieldCheck size={26} />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">ยืนยันตัวตนสองชั้น</h2>
            <p className="text-gray-400 text-sm mb-6">
                {useRecovery
                    ? "กรอกรหัสสำรองที่คุณบันทึกไว้ (ใช้ได้ครั้งเดียว)"
                    : "กรอกรหัส 6 หลักจากแอป Authenticator ของคุณ"}
            </p>

            {error && <Alert>{error}</Alert>}

            <form onSubmit={onFormSubmit} className="space-y-4">
                <input
                    ref={inputRef}
                    value={code}
                    onChange={handleChange}
                    inputMode={useRecovery ? "text" : "numeric"}
                    pattern={useRecovery ? undefined : "[0-9]{6}"}
                    autoComplete="one-time-code"
                    maxLength={useRecovery ? 24 : 6}
                    placeholder={useRecovery ? "xxxx-xxxx" : "000000"}
                    aria-label="รหัสยืนยัน"
                    disabled={loading}
                    className="w-full h-14 text-center text-2xl font-semibold tracking-[0.4em] bg-gray-50 border border-gray-200 rounded-xl outline-none text-gray-700 placeholder:text-gray-300 focus:bg-white focus:border-orange-400 focus:ring-4 focus:ring-orange-100 transition-all"
                />
                <SubmitButton loading={loading}>ยืนยัน</SubmitButton>
            </form>

            <button
                type="button"
                onClick={() => {
                    setUseRecovery((v) => !v);
                    setCode("");
                    setError("");
                }}
                className="block mx-auto mt-5 text-sm text-orange-500 hover:text-orange-600 font-medium"
            >
                {useRecovery ? "ใช้รหัสจากแอป Authenticator" : "ใช้รหัสสำรองแทน"}
            </button>
        </div>
    );
}