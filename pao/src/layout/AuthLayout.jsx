import { useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { Truck, Package, MapPin, ShieldCheck, Clock, Sparkles } from "lucide-react";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

const css = `
@keyframes auth-in-right{from{opacity:0;transform:translateX(36px)}to{opacity:1;transform:none}}
@keyframes auth-in-left{from{opacity:0;transform:translateX(-36px)}to{opacity:1;transform:none}}
@keyframes auth-fade{from{opacity:0}to{opacity:1}}
.auth-right{animation:auth-in-right .45s cubic-bezier(.22,1,.36,1) both}
.auth-left{animation:auth-in-left .45s cubic-bezier(.22,1,.36,1) both}
.auth-fade{animation:auth-fade .35s ease both}
@media (prefers-reduced-motion:reduce){.auth-right,.auth-left,.auth-fade{animation:none}}
`;

export default function AuthLayout() {
    const { pathname } = useLocation();

    // ทิศทาง animation: login -> register เลื่อนเข้าจากขวา, กลับ login เลื่อนจากซ้าย
    const nav = useRef({ path: null, dir: "auth-fade" });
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

    const content = (
        <div className="min-h-[100dvh] bg-[#fffaf5] flex items-center justify-center lg:p-6">
            <style>{css}</style>

            <div className="w-full min-h-[100dvh] lg:min-h-[600px] lg:max-w-[1040px] lg:max-h-[calc(100dvh-3rem)] bg-white lg:rounded-[28px] lg:shadow-[0_20px_70px_rgba(80,45,20,0.10)] overflow-hidden flex">
                {/* LEFT: BRANDING (ซ่อนบนมือถือ/แท็บเล็ต) */}
                <section className="hidden lg:flex lg:w-[45%] relative flex-col justify-between bg-gradient-to-br from-[#f28a43] via-[#e96d2c] to-[#d94e22] text-white p-9 xl:p-10 overflow-hidden">
                    <div className="absolute -top-28 -right-24 w-80 h-80 rounded-full border border-white/10" />
                    <div className="absolute -bottom-40 -left-32 w-96 h-96 rounded-full bg-white/5" />

                    <div className="relative flex items-center gap-3">
                        <div className="w-11 h-11 bg-white rounded-2xl flex items-center justify-center shadow-lg">
                            <Package className="w-6 h-6 text-[#e96d2c]" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold tracking-wide">
                                Sapwara<span className="font-light"> EXPRESS</span>
                            </h2>
                            <p className="text-[10px] tracking-[3px] text-white/70">FOOD DELIVERY SERVICE</p>
                        </div>
                    </div>

                    <div className="relative">
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 border border-white/20 text-xs tracking-wider mb-5">
                            <Sparkles size={13} />
                            FRESHNESS DELIVERED
                        </div>

                        <h1 className="text-3xl xl:text-[40px] font-bold leading-[1.25] mb-4">
                            ส่งความอร่อย
                            <br />
                            <span className="text-[#ffe4c9]">ถึงหน้าบ้านคุณ</span>
                        </h1>

                        <p className="text-white/80 leading-7 text-sm max-w-sm">
                            ซาลาเปาคุณภาพ สดใหม่ทุกวัน คัดสรรวัตถุดิบอย่างพิถีพิถัน
                            พร้อมบริการจัดส่งทั่วประเทศไทย
                        </p>

                        {/* ซ่อนอัตโนมัติเมื่อหน้าจอเตี้ย เพื่อให้พอดีไม่ต้องเลื่อน */}
                        <div className="relative mt-6 max-w-sm [@media(max-height:720px)]:hidden">
                            <div className="flex items-center justify-between relative z-10">
                                <div className="w-[72px] h-[72px] rounded-3xl bg-white/15 border border-white/20 backdrop-blur-md flex items-center justify-center">
                                    <Truck size={34} strokeWidth={1.5} />
                                </div>
                                <div className="w-[72px] h-[72px] rounded-3xl bg-[#fff1e5] text-[#e96d2c] flex items-center justify-center shadow-xl">
                                    <Package size={38} strokeWidth={1.5} />
                                </div>
                                <div className="w-[72px] h-[72px] rounded-3xl bg-white/15 border border-white/20 backdrop-blur-md flex items-center justify-center">
                                    <MapPin size={34} strokeWidth={1.5} />
                                </div>
                            </div>
                            <div className="absolute top-1/2 left-14 right-14 border-t-2 border-dashed border-white/50" />
                        </div>
                    </div>

                    <div className="relative">
                        <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/90 mb-4">
                            <span className="flex items-center gap-1.5"><ShieldCheck size={16} />ปลอดภัยทุกการจัดส่ง</span>
                            <span className="flex items-center gap-1.5"><Clock size={16} />ใส่ใจทุกขั้นตอน</span>
                            <span className="flex items-center gap-1.5"><Package size={16} />สดใหม่ถึงมือคุณ</span>
                        </div>
                        <p className="text-xs text-white/50">© 2026 Sapwara EXPRESS. All rights reserved.</p>
                    </div>
                </section>

                {/* RIGHT: ฟอร์ม (เลื่อนภายในได้ถ้าจอเตี้ยมาก) */}
                <section className="flex-1 overflow-y-auto overflow-x-hidden">
                    <div className="min-h-full flex items-center justify-center px-5 py-6 sm:px-10">
                        <div key={pathname} className={`w-full ${pathname.endsWith("/register") ? "max-w-[460px]" : "max-w-[400px]"} ${nav.current.dir}`}>
                            <div className="flex lg:hidden items-center gap-3 mb-6">
                                <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center">
                                    <Package className="text-orange-600" size={22} />
                                </div>
                                <h2 className="text-lg font-bold text-gray-800">
                                    Sapwara<span className="text-orange-500 font-light">EXPRESS</span>
                                </h2>
                            </div>

                            <Outlet />

                            <div className="flex items-center justify-center gap-2 mt-5 text-xs text-gray-400">
                                <ShieldCheck size={15} className="text-green-500" />
                                ข้อมูลของคุณได้รับการดูแลอย่างปลอดภัย
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );

    // ถ้าไม่ตั้ง client id จะไม่โหลด Google (ปุ่ม Google จะถูกซ่อน)
    return GOOGLE_CLIENT_ID ? (
        <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>{content}</GoogleOAuthProvider>
    ) : (
        content
    );
}