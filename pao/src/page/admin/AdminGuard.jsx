
import { useEffect, useState } from "react";
import {
    Link,
    Outlet,
    useLocation,
    useNavigate,
} from "react-router-dom";

import {
    ShieldAlert,
    Ban,
    ArrowLeft,
    ArrowRight,
    ShieldCheck,
    LockKeyhole,
    RefreshCw,
    Shield,
    Sparkles,
} from "lucide-react";

import { meAPI } from "../../api/adminApi";

const BACKOFFICE_ROLES = ["admin", "manager", "staff"];

// ตรวจสิทธิ์ฝั่ง Frontend เพื่อ UX เท่านั้น
// Backend ต้องตรวจสอบ requireBackoffice + requirePermission ทุก request

function LoadingScreen() {
    return (
        <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f8fafc] px-5">

            {/* Background */}
            <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-orange-200/30 blur-3xl" />
            <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-orange-100/50 blur-3xl" />

            <div className="relative w-full max-w-sm rounded-[32px] border border-white bg-white/90 p-10 text-center shadow-[0_20px_80px_rgba(15,23,42,0.07)] backdrop-blur-xl">

                <div className="relative mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-[26px] bg-orange-50">

                    <div className="absolute inset-0 animate-ping rounded-[26px] bg-orange-100/60" />

                    <ShieldCheck
                        size={38}
                        className="relative text-orange-500"
                    />
                </div>

                <h2 className="text-xl font-extrabold tracking-tight text-slate-800">
                    กำลังตรวจสอบสิทธิ์
                </h2>

                <p className="mt-2 text-sm text-slate-400">
                    กรุณารอสักครู่ ระบบกำลังตรวจสอบบัญชีของคุณ
                </p>

                <div className="mt-8 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full w-1/2 animate-[loading_1.5s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-orange-400 to-orange-600" />
                </div>

                <style>{`
                    @keyframes loading {
                        0% { transform: translateX(-100%); }
                        100% { transform: translateX(200%); }
                    }
                `}</style>

                <div className="mt-5 flex items-center justify-center gap-2 text-[11px] font-semibold uppercase tracking-[2px] text-slate-300">
                    <LockKeyhole size={12} />
                    Secure Backoffice
                </div>
            </div>
        </div>
    );
}

function AccessScreen({ type }) {

    const navigate = useNavigate();

    const screens = {
        forbidden: {
            icon: Ban,
            label: "ACCESS DENIED",
            title: "ไม่มีสิทธิ์เข้าถึง",
            description:
                "บัญชีของคุณไม่มีสิทธิ์ใช้งานระบบหลังบ้าน กรุณาตรวจสอบบัญชีหรือเข้าสู่ระบบด้วยบัญชีที่ได้รับอนุญาต",
            iconBg: "bg-red-50",
            iconColor: "text-red-500",
            accent: "from-red-500 to-rose-500",
            to: "/",
            cta: "กลับสู่หน้าหลัก",
            buttonIcon: ArrowLeft,
        },

        mfa: {
            icon: ShieldAlert,
            label: "SECURITY VERIFICATION",
            title: "กรุณาเปิดใช้งาน MFA",
            description:
                "เพื่อความปลอดภัยของระบบ บัญชีทีมงานหลังบ้านจำเป็นต้องเปิดการยืนยันตัวตนสองชั้น (MFA) ก่อนเข้าใช้งาน",
            iconBg: "bg-orange-50",
            iconColor: "text-orange-500",
            accent: "from-orange-400 to-orange-600",
            to: "/mfa-setup",
            cta: "ตั้งค่าความปลอดภัย",
            buttonIcon: ShieldCheck,
        },

        error: {
            icon: RefreshCw,
            label: "VERIFICATION ERROR",
            title: "ไม่สามารถตรวจสอบได้",
            description:
                "ระบบไม่สามารถตรวจสอบสิทธิ์ของคุณได้ในขณะนี้ กรุณาลองตรวจสอบอีกครั้ง",
            iconBg: "bg-slate-100",
            iconColor: "text-slate-500",
            accent: "from-slate-500 to-slate-700",
            to: null,
            cta: "ลองตรวจสอบอีกครั้ง",
            buttonIcon: RefreshCw,
        },
    };

    const config = screens[type];
    const Icon = config.icon;
    const ButtonIcon = config.buttonIcon;

    const handleAction = () => {
        if (type === "error") {
            navigate(0);
            return;
        }

        navigate(config.to);
    };

    return (
        <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f8fafc] px-4 py-10 sm:px-6">

            {/* Background Decorations */}
            <div className="pointer-events-none absolute -left-40 -top-40 h-[450px] w-[450px] rounded-full bg-orange-200/20 blur-[100px]" />

            <div className="pointer-events-none absolute -bottom-40 -right-40 h-[450px] w-[450px] rounded-full bg-orange-100/40 blur-[100px]" />

            <div className="pointer-events-none absolute inset-0 opacity-[0.035]"
                style={{
                    backgroundImage:
                        "radial-gradient(#64748b 1px, transparent 1px)",
                    backgroundSize: "24px 24px",
                }}
            />

            {/* Main Card */}
            <div className="relative w-full max-w-[470px] animate-[fadeUp_.6s_ease-out]">

                <div className="overflow-hidden rounded-[32px] border border-slate-100 bg-white shadow-[0_25px_80px_rgba(15,23,42,0.08)]">

                    {/* Top Accent */}
                    <div className={`h-1.5 w-full bg-gradient-to-r ${config.accent}`} />

                    <div className="px-6 py-10 text-center sm:px-10 sm:py-12">

                        {/* Brand */}
                        <div className="mb-9 flex items-center justify-center gap-2.5">

                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white shadow-lg shadow-orange-500/20">
                                <Shield size={19} />
                            </div>

                            <span className="text-sm font-extrabold tracking-[1.5px] text-slate-700">
                                SECURE BACKOFFICE
                            </span>
                        </div>

                        {/* Icon */}
                        <div className="relative mx-auto mb-7 flex h-24 w-24 items-center justify-center">

                            <div className={`absolute inset-0 rounded-[30px] ${config.iconBg} opacity-50`} />

                            <div className={`absolute inset-2 rounded-[25px] ${config.iconBg}`} />

                            <Icon
                                size={43}
                                strokeWidth={1.7}
                                className={`relative ${config.iconColor}`}
                            />

                            {type === "mfa" && (
                                <div className="absolute -right-1 -top-1 flex h-8 w-8 items-center justify-center rounded-full border-4 border-white bg-orange-500 text-white">
                                    <LockKeyhole size={13} />
                                </div>
                            )}
                        </div>

                        {/* Label */}
                        <div className="mb-3 flex justify-center">
                            <span className={`rounded-full px-3 py-1.5 text-[10px] font-bold tracking-[1.8px] ${config.iconBg} ${config.iconColor}`}>
                                {config.label}
                            </span>
                        </div>

                        {/* Title */}
                        <h1 className="text-2xl font-extrabold tracking-tight text-slate-800 sm:text-[28px]">
                            {config.title}
                        </h1>

                        {/* Description */}
                        <p className="mx-auto mt-4 max-w-[350px] text-sm leading-7 text-slate-500">
                            {config.description}
                        </p>

                        {/* Security Information */}
                        <div className="mt-8 flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-4 text-left">

                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm">
                                <ShieldCheck size={20} />
                            </div>

                            <div>
                                <p className="text-xs font-bold text-slate-700">
                                    ระบบรักษาความปลอดภัย
                                </p>
                                <p className="mt-1 text-[11px] text-slate-400">
                                    Protected Backoffice Environment
                                </p>
                            </div>

                            <div className="ml-auto">
                                <Sparkles size={16} className="text-orange-400" />
                            </div>
                        </div>

                        {/* Main Button */}
                        <button
                            type="button"
                            onClick={handleAction}
                            className={`mt-8 flex h-13 w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r ${config.accent} px-5 py-4 text-sm font-bold text-white shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl active:scale-[0.98]`}
                        >
                            <ButtonIcon size={18} />
                            {config.cta}
                            <ArrowRight size={16} className="ml-auto" />
                        </button>

                        {/* Login Link */}
                        <Link
                            to="/login"
                            className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-slate-400 transition-colors hover:text-orange-500"
                        >
                            เข้าสู่ระบบด้วยบัญชีอื่น
                            <ArrowRight size={14} />
                        </Link>
                    </div>
                </div>

                {/* Footer */}
                <div className="mt-7 flex flex-col items-center justify-center gap-2">

                    <div className="flex items-center gap-2 text-[10px] font-bold tracking-[2px] text-slate-300">
                        <LockKeyhole size={12} />
                        SECURE ACCESS CONTROL
                    </div>

                    <p className="text-[11px] text-slate-400">
                        © {new Date().getFullYear()} Backoffice System. All rights reserved.
                    </p>
                </div>
            </div>

            <style>{`
                @keyframes fadeUp {
                    from {
                        opacity: 0;
                        transform: translateY(20px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
            `}</style>
        </div>
    );
}

export default function AdminGuard() {

    const navigate = useNavigate();
    const location = useLocation();

    const [state, setState] = useState({
        status: "loading",
        user: null,
        permissions: [],
    });

    useEffect(() => {

        let alive = true;

        const verifyAccess = async () => {
            try {

                const { user, permissions } = await meAPI();

                if (!alive) return;

                if (!BACKOFFICE_ROLES.includes(user?.role)) {
                    setState({
                        status: "forbidden",
                        user: null,
                        permissions: [],
                    });
                    return;
                }

                if (!user?.mfa_enabled) {
                    setState({
                        status: "mfa",
                        user: null,
                        permissions: [],
                    });
                    return;
                }

                setState({
                    status: "ok",
                    user,
                    permissions: Array.isArray(permissions)
                        ? permissions
                        : [],
                });

            } catch (err) {

                if (!alive) return;

                const status = err?.response?.status;

                if (
                    status === 401 ||
                    (status === 403 && err?.response?.data?.mfa_required)
                ) {
                    navigate("/login", {
                        replace: true,
                        state: { from: location },
                    });

                    return;
                }

                setState({
                    status: "error",
                    user: null,
                    permissions: [],
                });
            }
        };

        verifyAccess();

        return () => {
            alive = false;
        };

    }, [navigate, location]);

    if (state.status === "loading") {
        return <LoadingScreen />;
    }

    if (state.status === "ok") {
        return (
            <Outlet
                context={{
                    user: state.user,
                    permissions: state.permissions,
                }}
            />
        );
    }

    return <AccessScreen type={state.status} />;
}
