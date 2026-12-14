
import { useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";

import {
    Truck,
    Package,
    MapPin,
    ShieldCheck,
    Clock,
    Sparkles,
    ArrowRight,
} from "lucide-react";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

const css = `
@keyframes auth-in-right {
    from { opacity: 0; transform: translateX(28px); }
    to { opacity: 1; transform: translateX(0); }
}

@keyframes auth-in-left {
    from { opacity: 0; transform: translateX(-28px); }
    to { opacity: 1; transform: translateX(0); }
}

@keyframes auth-fade {
    from { opacity: 0; }
    to { opacity: 1; }
}

.auth-right {
    animation: auth-in-right .45s cubic-bezier(.22,1,.36,1) both;
}

.auth-left {
    animation: auth-in-left .45s cubic-bezier(.22,1,.36,1) both;
}

.auth-fade {
    animation: auth-fade .35s ease both;
}

@media (max-height: 760px) and (min-width: 1024px) {
    .auth-decoration {
        display: none;
    }

    .auth-brand-content {
        gap: 1.25rem;
    }
}

@media (prefers-reduced-motion: reduce) {
    .auth-right,
    .auth-left,
    .auth-fade {
        animation: none;
    }
}
`;

export default function AuthLayout() {
    const { pathname } = useLocation();

    // Animation ตามทิศทางการเปลี่ยนหน้า
    const nav = useRef({
        path: null,
        dir: "auth-fade",
    });

    if (nav.current.path !== pathname) {
        nav.current = {
            path: pathname,
            dir:
                nav.current.path === null
                    ? "auth-fade"
                    : pathname.endsWith("/register")
                    ? "auth-right"
                    : "auth-left",
        };
    }

    const isRegister = pathname.endsWith("/register");

    const content = (
        <div className="min-h-[100dvh] bg-[#fffaf5] text-slate-800 lg:flex lg:items-center lg:justify-center lg:p-5 xl:p-8">

            <style>{css}</style>

            {/* MAIN AUTH CONTAINER */}

            <div
                className="
                    flex min-h-[100dvh] w-full flex-col overflow-hidden
                    bg-white
                    lg:min-h-0 lg:max-h-[min(780px,calc(100dvh-40px))]
                    lg:max-w-[1120px] lg:flex-row
                    lg:rounded-[30px]
                    lg:border lg:border-white
                    lg:shadow-[0_25px_80px_rgba(80,45,20,0.12)]
                "
            >

                {/* =====================================
                    LEFT SIDE : BRANDING
                ====================================== */}

                <section
                    className="
                        relative hidden w-[44%] shrink-0
                        flex-col justify-between overflow-hidden
                        bg-gradient-to-br from-[#f28a43] via-[#e96d2c] to-[#d94e22]
                        p-8 text-white
                        lg:flex xl:p-10
                    "
                >

                    {/* Background Decorations */}

                    <div className="pointer-events-none absolute -right-28 -top-28 h-80 w-80 rounded-full border border-white/10" />

                    <div className="pointer-events-none absolute -bottom-36 -left-36 h-[420px] w-[420px] rounded-full bg-white/[0.05]" />

                    <div className="pointer-events-none absolute right-0 top-1/2 h-64 w-64 -translate-y-1/2 rounded-full bg-orange-300/10 blur-3xl" />

                    {/* Brand */}

                    <div className="relative flex items-center gap-3">

                        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white text-[#e96d2c] shadow-lg shadow-orange-900/10">
                            <Package size={26} strokeWidth={2.2} />
                        </div>

                        <div>
                            <h2 className="text-xl font-extrabold tracking-wide">
                                Sapwara
                                <span className="ml-1 font-light">EXPRESS</span>
                            </h2>

                            <p className="mt-0.5 text-[9px] font-medium tracking-[3px] text-white/70">
                                FOOD DELIVERY SERVICE
                            </p>
                        </div>

                    </div>

                    {/* Brand Content */}

                    <div className="auth-brand-content relative my-auto flex flex-col gap-6 py-8">

                        <div>

                            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3.5 py-2 text-[10px] font-bold tracking-[1.5px] text-white/95 backdrop-blur-sm">
                                <Sparkles size={14} />
                                FRESHNESS DELIVERED
                            </div>

                            <h1 className="text-3xl font-extrabold leading-[1.3] xl:text-[42px]">
                                ส่งความอร่อย
                                <br />
                                <span className="text-[#ffe4c9]">
                                    ถึงหน้าบ้านคุณ
                                </span>
                            </h1>

                            <p className="mt-5 max-w-[350px] text-sm leading-7 text-white/80 xl:text-[15px]">
                                ซาลาเปาคุณภาพ สดใหม่ทุกวัน
                                คัดสรรวัตถุดิบอย่างพิถีพิถัน
                                พร้อมบริการจัดส่งทั่วประเทศไทย
                            </p>

                        </div>

                        {/* Delivery Illustration */}

                        <div className="auth-decoration relative mt-2 max-w-[370px]">

                            <div className="relative z-10 flex items-center justify-between">

                                <div className="grid h-[68px] w-[68px] place-items-center rounded-[22px] border border-white/20 bg-white/15 shadow-lg backdrop-blur-md">
                                    <Truck size={32} strokeWidth={1.6} />
                                </div>

                                <div className="grid h-[76px] w-[76px] place-items-center rounded-[24px] bg-[#fff3e9] text-[#e96d2c] shadow-xl shadow-orange-950/10">
                                    <Package size={38} strokeWidth={1.7} />
                                </div>

                                <div className="grid h-[68px] w-[68px] place-items-center rounded-[22px] border border-white/20 bg-white/15 shadow-lg backdrop-blur-md">
                                    <MapPin size={32} strokeWidth={1.6} />
                                </div>

                            </div>

                            <div className="absolute left-[58px] right-[58px] top-1/2 border-t-2 border-dashed border-white/40" />

                        </div>

                        {/* Small Highlight */}

                        <div className="auth-decoration flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">

                            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/15">
                                <ShieldCheck size={21} />
                            </div>

                            <div>
                                <p className="text-xs font-bold">
                                    Freshness & Quality
                                </p>

                                <p className="mt-1 text-[11px] text-white/70">
                                    ใส่ใจคุณภาพในทุกขั้นตอนการจัดส่ง
                                </p>
                            </div>

                            <ArrowRight size={17} className="ml-auto text-white/60" />

                        </div>

                    </div>

                    {/* Footer */}

                    <div className="relative">

                        <div className="mb-4 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-white/90">

                            <span className="flex items-center gap-1.5">
                                <ShieldCheck size={15} />
                                ปลอดภัยทุกการจัดส่ง
                            </span>

                            <span className="flex items-center gap-1.5">
                                <Clock size={15} />
                                ใส่ใจทุกขั้นตอน
                            </span>

                            <span className="flex items-center gap-1.5">
                                <Package size={15} />
                                สดใหม่ถึงมือคุณ
                            </span>

                        </div>

                        <div className="border-t border-white/15 pt-4">
                            <p className="text-[10px] text-white/55">
                                © 2026 Sapwara EXPRESS. All rights reserved.
                            </p>
                        </div>

                    </div>

                </section>

                {/* =====================================
                    RIGHT SIDE : FORM
                ====================================== */}

                <section
                    className="
                        relative flex min-h-[100dvh] min-w-0 flex-1
                        flex-col overflow-y-auto overflow-x-hidden
                        bg-white
                        lg:min-h-0
                    "
                >

                    {/* Mobile Brand Header */}

                    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 lg:hidden">

                        <div className="flex items-center gap-2.5">

                            <div className="grid h-10 w-10 place-items-center rounded-xl bg-orange-100 text-orange-600">
                                <Package size={22} />
                            </div>

                            <div>
                                <h2 className="text-base font-extrabold text-slate-800">
                                    Sapwara
                                    <span className="ml-1 font-light text-orange-500">
                                        EXPRESS
                                    </span>
                                </h2>

                                <p className="text-[9px] tracking-[2px] text-slate-400">
                                    FOOD DELIVERY SERVICE
                                </p>
                            </div>

                        </div>

                        <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-600">
                            <ShieldCheck size={14} />
                            Secure
                        </div>

                    </div>

                    {/* Form Content */}

                    <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-10 lg:px-10 xl:px-14">

                        <div
                            key={pathname}
                            className={`
                                w-full
                                ${isRegister ? "max-w-[440px]" : "max-w-[390px]"}
                                ${nav.current.dir}
                            `}
                        >

                            {/* Desktop Heading */}

                            <div className="mb-7 hidden lg:block">

                                <div className="mb-3 flex items-center gap-2 text-[11px] font-medium text-slate-400">
                                    <span>Account</span>
                                    <span>/</span>
                                    <span className="font-semibold text-orange-500">
                                        {isRegister ? "Create Account" : "Sign In"}
                                    </span>
                                </div>

                                <div className="h-1 w-10 rounded-full bg-orange-500" />

                            </div>

                            <Outlet />

                            {/* Security Footer */}

                            <div className="mt-7 border-t border-slate-100 pt-5">

                                <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400">
                                    <ShieldCheck size={15} className="text-emerald-500" />
                                    ข้อมูลของคุณได้รับการดูแลอย่างปลอดภัย
                                </div>

                                <p className="mt-2 text-center text-[10px] text-slate-300">
                                    © 2026 Sapwara EXPRESS
                                </p>

                            </div>

                        </div>

                    </div>

                </section>

            </div>

        </div>
    );

    // ไม่โหลด Google OAuth ถ้าไม่มี Client ID
    return GOOGLE_CLIENT_ID ? (
        <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
            {content}
        </GoogleOAuthProvider>
    ) : (
        content
    );
}
