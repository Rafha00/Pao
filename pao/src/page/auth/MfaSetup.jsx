import { useEffect, useState } from "react";
import { ShieldCheck, Copy } from "lucide-react";
import { mfaStatusAPI, mfaSetupAPI, mfaEnableAPI, mfaDisableAPI } from "../../api/authApi";
import { Alert, SubmitButton, inputCls } from "./AuthParts";

// วางในหน้าที่ต้อง login แล้ว เช่น /settings/security
export default function MfaSetup() {
    const [status, setStatus] = useState(null);
    const [setup, setSetup] = useState(null); // {qr, secret}
    const [codes, setCodes] = useState(null);
    const [code, setCode] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const load = () => mfaStatusAPI().then(setStatus).catch(() => setError("โหลดข้อมูลไม่สำเร็จ"));
    useEffect(() => { load(); }, []);

    const run = async (fn, fail) => {
        setLoading(true);
        setError("");
        try { await fn(); }
        catch (e) { setError(e?.response?.status === 429 ? "ลองหลายครั้งเกินไป กรุณารอสักครู่" : fail); }
        finally { setLoading(false); }
    };

    const start = () => run(async () => setSetup(await mfaSetupAPI()), "เริ่มตั้งค่าไม่สำเร็จ");
    const enable = (e) => {
        e.preventDefault();
        run(async () => {
            const r = await mfaEnableAPI(code);
            setCodes(r.recovery_codes);
            setSetup(null);
            setCode("");
            load();
        }, "รหัสไม่ถูกต้อง");
    };
    const disable = (e) => {
        e.preventDefault();
        run(async () => {
            await mfaDisableAPI({ password, code });
            setPassword(""); setCode(""); load();
        }, "รหัสผ่านหรือรหัสยืนยันไม่ถูกต้อง (บัญชีแอดมินปิด MFA ไม่ได้)");
    };

    const codeInput = (
        <input
            value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000"
            aria-label="รหัส 6 หลัก"
            className={`${inputCls} pl-4 text-center tracking-[0.4em] font-semibold`}
        />
    );

    return (
        <div className="max-w-md mx-auto p-6 bg-white rounded-2xl border border-gray-100 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
                <div className="w-11 h-11 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
                    <ShieldCheck size={24} />
                </div>
                <div>
                    <h2 className="text-lg font-bold text-gray-800">ยืนยันตัวตนสองชั้น (MFA)</h2>
                    <p className="text-xs text-gray-400">{status?.mfa_enabled ? "เปิดใช้งานอยู่" : "ยังไม่ได้เปิดใช้งาน"}</p>
                </div>
            </div>

            {error && <Alert>{error}</Alert>}

            {codes && (
                <div className="mb-4">
                    <Alert type="success">เปิดใช้งานแล้ว กรุณาบันทึกรหัสสำรองไว้ จะแสดงครั้งนี้ครั้งเดียว</Alert>
                    <div className="grid grid-cols-2 gap-2 p-3 bg-gray-50 rounded-xl font-mono text-sm text-gray-700">
                        {codes.map((c) => <span key={c}>{c}</span>)}
                    </div>
                    <button type="button" onClick={() => navigator.clipboard?.writeText(codes.join("\n"))}
                        className="mt-2 flex items-center gap-1.5 text-sm text-orange-500 font-medium">
                        <Copy size={15} /> คัดลอกทั้งหมด
                    </button>
                </div>
            )}

            {status && !status.mfa_enabled && !setup && (
                <button onClick={start} disabled={loading}
                    className="w-full h-11 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold disabled:opacity-60">
                    เริ่มตั้งค่า MFA
                </button>
            )}

            {setup && (
                <form onSubmit={enable} className="space-y-3">
                    <p className="text-sm text-gray-500">สแกน QR ด้วยแอป Authenticator แล้วกรอกรหัส 6 หลัก</p>
                    <img src={setup.qr} alt="QR code สำหรับ MFA" className="mx-auto w-44 h-44" />
                    <p className="text-xs text-gray-400 text-center break-all">หรือกรอกคีย์เอง: {setup.secret}</p>
                    {codeInput}
                    <SubmitButton loading={loading}>เปิดใช้งาน</SubmitButton>
                </form>
            )}

            {status?.mfa_enabled && (
                <>
                    <p className="text-sm text-gray-500 mb-3">รหัสสำรองที่ยังใช้ได้: {status.recovery_remaining} รหัส</p>
                    <form onSubmit={disable} className="space-y-3">
                        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                            placeholder="รหัสผ่านปัจจุบัน" autoComplete="current-password" maxLength={128}
                            className={`${inputCls} pl-4`} />
                        {codeInput}
                        <button disabled={loading || !password || code.length !== 6}
                            className="w-full h-11 rounded-xl border border-red-200 text-red-600 text-sm font-semibold hover:bg-red-50 disabled:opacity-50">
                            ปิดใช้งาน MFA
                        </button>
                    </form>
                </>
            )}
        </div>
    );
}