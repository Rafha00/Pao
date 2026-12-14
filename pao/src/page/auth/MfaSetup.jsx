
import { useCallback, useEffect, useState } from "react";

import {
    ShieldCheck,
    Shield,
    ShieldOff,
    Copy,
    Check,
    KeyRound,
    Smartphone,
    LockKeyhole,
    Fingerprint,
    AlertTriangle,
    RefreshCw,
    Eye,
    EyeOff,
    ChevronRight,
} from "lucide-react";

import {
    mfaStatusAPI,
    mfaSetupAPI,
    mfaEnableAPI,
    mfaDisableAPI,
} from "../../api/authApi";

import {
    Alert,
    SubmitButton,
    inputCls,
} from "./AuthParts";

export default function MfaSetup() {
    const [status, setStatus] = useState(null);
    const [setup, setSetup] = useState(null);
    const [codes, setCodes] = useState(null);

    const [code, setCode] = useState("");
    const [password, setPassword] = useState("");

    const [loading, setLoading] = useState(false);
    const [statusLoading, setStatusLoading] = useState(true);
    const [error, setError] = useState("");

    const [copied, setCopied] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    // ================= LOAD MFA STATUS =================

    const load = useCallback(async () => {
        setStatusLoading(true);

        try {
            const result = await mfaStatusAPI();
            setStatus(result);
            setError("");
        } catch {
            setError("ไม่สามารถโหลดข้อมูลความปลอดภัยได้ กรุณาลองอีกครั้ง");
        } finally {
            setStatusLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    // ================= COMMON ACTION =================

    const run = async (fn, failMessage) => {
        setLoading(true);
        setError("");

        try {
            await fn();
        } catch (e) {
            setError(
                e?.response?.status === 429
                    ? "คุณดำเนินการบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่"
                    : failMessage
            );
        } finally {
            setLoading(false);
        }
    };

    // ================= START MFA =================

    const start = () =>
        run(async () => {
            const result = await mfaSetupAPI();

            setSetup(result);
            setCode("");
            setCodes(null);
        }, "ไม่สามารถเริ่มตั้งค่า MFA ได้ กรุณาลองใหม่");

    // ================= ENABLE MFA =================

    const enable = (e) => {
        e.preventDefault();

        if (code.length !== 6) {
            setError("กรุณากรอกรหัสยืนยัน 6 หลักให้ครบ");
            return;
        }

        run(async () => {
            const result = await mfaEnableAPI(code);

            setCodes(result.recovery_codes);
            setSetup(null);
            setCode("");

            await load();
        }, "รหัสยืนยันไม่ถูกต้อง หรือไม่สามารถเปิดใช้งาน MFA ได้");
    };

    // ================= DISABLE MFA =================

    const disable = (e) => {
        e.preventDefault();

        if (!password || code.length !== 6) {
            setError("กรุณากรอกรหัสผ่านและรหัส OTP ให้ครบ");
            return;
        }

        run(async () => {
            await mfaDisableAPI({
                password,
                code,
            });

            setPassword("");
            setCode("");
            setSetup(null);
            setCodes(null);

            await load();
        }, "รหัสผ่านหรือรหัสยืนยันไม่ถูกต้อง (บัญชีแอดมินไม่สามารถปิด MFA ได้)");
    };

    // ================= COPY CODES =================

    const copyCodes = async () => {
        try {
            await navigator.clipboard.writeText(codes.join("\n"));
            setCopied(true);

            setTimeout(() => {
                setCopied(false);
            }, 2500);
        } catch {
            setError("ไม่สามารถคัดลอกรหัสได้ กรุณาคัดลอกด้วยตนเอง");
        }
    };

    const copySecret = async () => {
        try {
            await navigator.clipboard.writeText(setup.secret);
            setError("");
        } catch {
            setError("ไม่สามารถคัดลอก Secret Key ได้");
        }
    };

    // ================= OTP INPUT =================

    const codeInput = (
        <div className="w-full min-w-0">
            <label className="mb-2 block text-xs font-bold text-slate-700">
                รหัสยืนยัน OTP
            </label>

            <div className="relative">
                <input
                    value={code}
                    onChange={(e) =>
                        setCode(
                            e.target.value.replace(/\D/g, "").slice(0, 6)
                        )
                    }
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="000000"
                    aria-label="รหัส OTP 6 หลัก"
                    className={`${inputCls} h-14 w-full rounded-xl border-slate-200 bg-slate-50 pl-4 pr-12 text-center text-xl font-extrabold tracking-[0.5em] text-slate-800 transition focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-100`}
                />

                <div className="pointer-events-none absolute inset-y-0 right-4 flex items-center">
                    <Fingerprint size={20} className="text-slate-300" />
                </div>
            </div>

            <p className="mt-2 text-[11px] text-slate-400">
                กรอกรหัส 6 หลักจากแอป Authenticator ของคุณ
            </p>
        </div>
    );

    // ================= INITIAL LOADING =================

    if (statusLoading && !status) {
        return (
            <div className="mx-auto w-full max-w-2xl space-y-5">
                <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
                <div className="h-64 animate-pulse rounded-2xl bg-white" />
            </div>
        );
    }

    // ================= MAIN UI =================

    return (
        <div className="mx-auto w-full max-w-2xl min-w-0 space-y-5">

            {/* ================= HEADER ================= */}

            <div className="flex min-w-0 flex-col justify-between gap-3 sm:flex-row sm:items-center">

                <div className="min-w-0">
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-400">
                        <span>Settings</span>
                        <ChevronRight size={13} />
                        <span className="text-orange-500">Security</span>
                    </div>

                    <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                        Security Center
                    </h1>

                    <p className="mt-2 text-sm leading-relaxed text-slate-500">
                        จัดการความปลอดภัยและการยืนยันตัวตนของบัญชีผู้ใช้
                    </p>
                </div>

                <button
                    type="button"
                    onClick={load}
                    disabled={statusLoading}
                    className="inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-600 shadow-sm transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-600 disabled:opacity-50 sm:self-center"
                >
                    <RefreshCw
                        size={15}
                        className={statusLoading ? "animate-spin" : ""}
                    />
                    รีเฟรชข้อมูล
                </button>

            </div>

            {/* ================= SECURITY HERO ================= */}

            <section className="relative min-w-0 overflow-hidden rounded-2xl bg-[#172337] p-5 shadow-lg shadow-slate-200 sm:p-6">

                <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-orange-500/10 blur-3xl" />

                <div className="relative flex min-w-0 flex-col items-start gap-5">

                    {/* Icon and description */}

                    <div className="flex w-full min-w-0 items-start gap-3">

                        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/10 text-orange-400">
                            <ShieldCheck size={26} />
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="text-[10px] font-bold uppercase tracking-[2px] text-orange-400">
                                Account Protection
                            </p>

                            <h2 className="mt-2 break-words text-xl font-extrabold leading-tight text-white sm:text-2xl">
                                Two-Factor Authentication
                            </h2>

                            <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-400 sm:text-sm">
                                เพิ่มความปลอดภัยให้บัญชีด้วยการยืนยันตัวตนสองชั้น
                                ช่วยป้องกันการเข้าถึงบัญชีโดยไม่ได้รับอนุญาต
                            </p>
                        </div>

                    </div>

                    {/* MFA Status */}

                    <div className="w-full min-w-0 border-t border-white/10 pt-4">

                        <div className={`inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border px-3 py-2 text-[10px] font-bold sm:text-xs ${
                            status?.mfa_enabled
                                ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                                : "border-amber-400/20 bg-amber-400/10 text-amber-300"
                        }`}>
                            <span className={`h-2 w-2 shrink-0 rounded-full ${
                                status?.mfa_enabled
                                    ? "bg-emerald-400"
                                    : "bg-amber-400"
                            }`} />

                            {status?.mfa_enabled
                                ? "MFA ENABLED"
                                : "MFA NOT ENABLED"}
                        </div>

                    </div>

                    {/* Summary */}

                    <div className="grid w-full min-w-0 grid-cols-2 gap-3 border-t border-white/10 pt-4">

                        <div className="min-w-0">
                            <p className="text-[10px] font-medium text-slate-400 sm:text-xs">
                                Authentication
                            </p>

                            <p className="mt-1 break-words text-sm font-bold text-white">
                                {status?.mfa_enabled ? "Protected" : "Basic"}
                            </p>
                        </div>

                        <div className="min-w-0">
                            <p className="text-[10px] font-medium text-slate-400 sm:text-xs">
                                Recovery Codes
                            </p>

                            <p className="mt-1 break-words text-sm font-bold text-white">
                                {status?.mfa_enabled
                                    ? `${status.recovery_remaining ?? 0} Codes Remaining`
                                    : "Not Available"}
                            </p>
                        </div>

                    </div>

                </div>

            </section>

            {/* ================= ERROR ================= */}

            {error && (
                <div role="alert" className="min-w-0">
                    <Alert>{error}</Alert>
                </div>
            )}

            {/* ================= RECOVERY CODES ================= */}

            {codes && (

                <section className="min-w-0 overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">

                    <div className="flex min-w-0 items-start gap-3 bg-emerald-50 p-4 sm:p-5">

                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-600">
                            <ShieldCheck size={22} />
                        </div>

                        <div className="min-w-0">
                            <h3 className="text-sm font-extrabold text-emerald-900">
                                เปิดใช้งาน MFA สำเร็จแล้ว
                            </h3>

                            <p className="mt-1 text-xs leading-relaxed text-emerald-700">
                                กรุณาบันทึกรหัสสำรองไว้ในที่ปลอดภัย
                                รหัสเหล่านี้จะแสดงให้เห็นเพียงครั้งเดียว
                            </p>
                        </div>

                    </div>

                    <div className="min-w-0 p-4 sm:p-5">

                        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">

                            <div>
                                <p className="text-sm font-bold text-slate-800">
                                    Recovery Codes
                                </p>

                                <p className="mt-1 text-xs text-slate-400">
                                    รหัสสำรองสำหรับเข้าสู่ระบบในกรณีฉุกเฉิน
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={copyCodes}
                                className={`inline-flex h-10 items-center justify-center gap-2 self-start rounded-xl px-4 text-xs font-bold transition ${
                                    copied
                                        ? "bg-emerald-100 text-emerald-700"
                                        : "bg-orange-500 text-white shadow-md shadow-orange-100 hover:bg-orange-600"
                                }`}
                            >
                                {copied ? <Check size={15} /> : <Copy size={15} />}
                                {copied ? "คัดลอกแล้ว" : "คัดลอกทั้งหมด"}
                            </button>

                        </div>

                        <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 sm:grid-cols-3">

                            {codes.map((item, index) => (
                                <div
                                    key={`${item}-${index}`}
                                    className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-slate-100 bg-white px-2 py-3 sm:px-3"
                                >
                                    <span className="shrink-0 text-[10px] font-bold text-slate-300">
                                        {String(index + 1).padStart(2, "0")}
                                    </span>

                                    <span className="break-all font-mono text-xs font-bold tracking-wide text-slate-700">
                                        {item}
                                    </span>
                                </div>
                            ))}

                        </div>

                        <div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-700">
                            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                            ห้ามเปิดเผย Recovery Codes ให้ผู้อื่นทราบ
                            และไม่ควรเก็บไว้ในที่เดียวกับรหัสผ่าน
                        </div>

                    </div>

                </section>

            )}

            {/* ================= ENABLE MFA ================= */}

            {status && !status.mfa_enabled && !setup && (

                <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                    <div className="flex items-center gap-3 border-b border-slate-100 p-4 sm:p-5">

                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-500">
                            <Smartphone size={21} />
                        </div>

                        <div className="min-w-0">
                            <h3 className="text-sm font-extrabold text-slate-900">
                                เปิดใช้งาน MFA
                            </h3>

                            <p className="mt-1 text-xs text-slate-400">
                                เพิ่มขั้นตอนการยืนยันตัวตนให้กับบัญชี
                            </p>
                        </div>

                    </div>

                    <div className="min-w-0 p-4 sm:p-5">

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

                            <div className="rounded-xl bg-slate-50 p-4">
                                <div className="mb-3 grid h-9 w-9 place-items-center rounded-lg bg-white text-orange-500 shadow-sm">
                                    <Smartphone size={18} />
                                </div>

                                <p className="text-xs font-bold text-slate-800">
                                    01. เตรียมแอป
                                </p>

                                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                                    เปิดแอป Authenticator บนอุปกรณ์ของคุณ
                                </p>
                            </div>

                            <div className="rounded-xl bg-slate-50 p-4">
                                <div className="mb-3 grid h-9 w-9 place-items-center rounded-lg bg-white text-orange-500 shadow-sm">
                                    <Shield size={18} />
                                </div>

                                <p className="text-xs font-bold text-slate-800">
                                    02. สแกน QR
                                </p>

                                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                                    สแกน QR Code เพื่อเพิ่มบัญชี
                                </p>
                            </div>

                            <div className="rounded-xl bg-slate-50 p-4">
                                <div className="mb-3 grid h-9 w-9 place-items-center rounded-lg bg-white text-orange-500 shadow-sm">
                                    <Fingerprint size={18} />
                                </div>

                                <p className="text-xs font-bold text-slate-800">
                                    03. ยืนยันตัวตน
                                </p>

                                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                                    กรอกรหัส 6 หลักเพื่อเปิดใช้งาน
                                </p>
                            </div>

                        </div>

                        <button
                            type="button"
                            onClick={start}
                            disabled={loading}
                            className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-orange-500 text-sm font-bold text-white shadow-md shadow-orange-100 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <ShieldCheck size={17} />
                            {loading ? "กำลังดำเนินการ..." : "เริ่มตั้งค่า MFA"}
                        </button>

                    </div>

                </section>

            )}

            {/* ================= QR SETUP ================= */}

            {setup && (

                <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                    <div className="flex items-center gap-3 border-b border-slate-100 p-4 sm:p-5">

                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-500">
                            <KeyRound size={21} />
                        </div>

                        <div className="min-w-0">
                            <h3 className="text-sm font-extrabold text-slate-900">
                                ตั้งค่า Authenticator
                            </h3>

                            <p className="mt-1 text-xs text-slate-400">
                                เชื่อมต่อแอป Authenticator กับบัญชีของคุณ
                            </p>
                        </div>

                    </div>

                    <div className="grid min-w-0 grid-cols-1 gap-5 p-4 sm:p-5 md:grid-cols-2">

                        {/* QR CODE */}

                        <div className="flex min-w-0 flex-col items-center justify-center rounded-xl bg-slate-50 p-4">

                            <p className="mb-4 text-xs font-bold text-slate-600">
                                SCAN QR CODE
                            </p>

                            <div className="max-w-full rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
                                <img
                                    src={setup.qr}
                                    alt="QR Code สำหรับตั้งค่า MFA"
                                    className="h-44 w-44 max-w-full object-contain"
                                />
                            </div>

                            <p className="mt-3 text-center text-[11px] leading-relaxed text-slate-400">
                                เปิดแอป Authenticator แล้วสแกน QR Code นี้
                            </p>

                        </div>

                        {/* SECRET KEY */}

                        <div className="flex min-w-0 flex-col justify-center">

                            <div className="flex items-center gap-2">
                                <LockKeyhole size={16} className="text-orange-500" />

                                <p className="text-sm font-bold text-slate-800">
                                    ตั้งค่าด้วยตนเอง
                                </p>
                            </div>

                            <p className="mt-2 text-xs leading-relaxed text-slate-400">
                                หากไม่สามารถสแกน QR Code ได้
                                สามารถใช้ Secret Key เพื่อเพิ่มบัญชีด้วยตนเอง
                            </p>

                            <div className="mt-4 min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-3">

                                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    Secret Key
                                </p>

                                <p className="break-all font-mono text-xs font-bold leading-relaxed text-slate-800">
                                    {setup.secret}
                                </p>

                                <button
                                    type="button"
                                    onClick={copySecret}
                                    className="mt-3 flex items-center gap-2 text-xs font-bold text-orange-600 hover:text-orange-700"
                                >
                                    <Copy size={14} />
                                    คัดลอก Secret Key
                                </button>

                            </div>

                            <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-700">
                                <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                                อย่าเปิดเผย QR Code หรือ Secret Key ให้ผู้อื่น
                            </div>

                        </div>

                    </div>

                    {/* VERIFY FORM */}

                    <form
                        onSubmit={enable}
                        className="min-w-0 border-t border-slate-100 p-4 sm:p-5"
                    >

                        <div className="mb-4">
                            <h4 className="text-sm font-extrabold text-slate-900">
                                ยืนยันการตั้งค่า
                            </h4>

                            <p className="mt-1 text-xs leading-relaxed text-slate-400">
                                กรอกรหัสจากแอป Authenticator เพื่อยืนยันการเปิด MFA
                            </p>
                        </div>

                        <div className="mx-auto w-full max-w-sm space-y-4">

                            {codeInput}

                            <SubmitButton loading={loading}>
                                <span className="inline-flex items-center justify-center gap-2">
                                    <ShieldCheck size={17} />
                                    ยืนยันและเปิดใช้งาน MFA
                                </span>
                            </SubmitButton>

                        </div>

                    </form>

                </section>

            )}

            {/* ================= DISABLE MFA ================= */}

            {status?.mfa_enabled && (

                <section className="min-w-0 overflow-hidden rounded-2xl border border-red-100 bg-white shadow-sm">

                    <div className="flex min-w-0 items-start gap-3 border-b border-red-100 bg-red-50/70 p-4 sm:p-5">

                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-100 text-red-600">
                            <ShieldOff size={21} />
                        </div>

                        <div className="min-w-0">
                            <h3 className="break-words text-sm font-extrabold text-red-900">
                                ปิดใช้งาน Two-Factor Authentication
                            </h3>

                            <p className="mt-1 text-xs leading-relaxed text-red-700">
                                การปิด MFA จะลดระดับความปลอดภัยของบัญชี
                                กรุณายืนยันตัวตนก่อนดำเนินการ
                            </p>
                        </div>

                    </div>

                    <form
                        onSubmit={disable}
                        className="min-w-0 space-y-4 p-4 sm:p-5"
                    >

                        {/* PASSWORD */}

                        <div className="min-w-0">
                            <label className="mb-2 block text-xs font-bold text-slate-700">
                                รหัสผ่านปัจจุบัน
                            </label>

                            <div className="relative">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="กรอกรหัสผ่านปัจจุบัน"
                                    autoComplete="current-password"
                                    maxLength={128}
                                    className={`${inputCls} h-12 w-full rounded-xl border-slate-200 bg-slate-50 pl-4 pr-12 focus:border-red-300 focus:bg-white focus:ring-4 focus:ring-red-50`}
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                                    className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-700"
                                >
                                    {showPassword
                                        ? <EyeOff size={18} />
                                        : <Eye size={18} />
                                    }
                                </button>
                            </div>
                        </div>

                        {codeInput}

                        <button
                            type="submit"
                            disabled={loading || !password || code.length !== 6}
                            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white text-sm font-bold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <ShieldOff size={17} />
                            {loading ? "กำลังดำเนินการ..." : "ยืนยันและปิดใช้งาน MFA"}
                        </button>

                        <p className="text-center text-[11px] leading-relaxed text-slate-400">
                            ระบบอาจไม่อนุญาตให้บัญชีผู้ดูแลระบบปิดใช้งาน MFA
                            ตามนโยบายความปลอดภัย
                        </p>

                    </form>

                </section>

            )}

            {/* ================= SECURITY FOOTER ================= */}

            <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">

                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                    <LockKeyhole size={17} />
                </div>

                <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800">
                        Your Account Security Matters
                    </p>

                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                        ควรเก็บรหัสผ่าน Secret Key และ Recovery Codes ไว้ในที่ปลอดภัย
                        และไม่แบ่งปันข้อมูลเหล่านี้กับบุคคลอื่น
                    </p>
                </div>

            </div>

        </div>
    );
}
