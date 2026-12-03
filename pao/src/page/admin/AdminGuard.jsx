import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ShieldAlert, Ban } from "lucide-react";
import { meAPI } from "../../api/adminApi";
import { Spinner } from "./ui";

// ตรวจสิทธิ์ฝั่งหน้าเว็บเพื่อประสบการณ์ใช้งานเท่านั้น
// การป้องกันจริงอยู่ที่ backend (requireAdmin) ทุก request
export default function AdminGuard() {
    const navigate = useNavigate();
    const location = useLocation();
    const [state, setState] = useState({ status: "loading", user: null });

    useEffect(() => {
        let alive = true;
        meAPI()
            .then(({ user }) => {
                if (!alive) return;
                if (user?.role !== "admin") setState({ status: "forbidden", user: null });
                else if (!user.mfa_enabled) setState({ status: "mfa", user: null });
                else setState({ status: "ok", user });
            })
            .catch((err) => {
                if (!alive) return;
                const s = err?.response?.status;
                if (s === 401 || (s === 403 && err.response.data?.mfa_required)) {
                    navigate("/login", { replace: true, state: { from: location } });
                } else setState({ status: "error", user: null });
            });
        return () => { alive = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (state.status === "loading") return <div className="min-h-screen bg-gray-50"><Spinner /></div>;

    if (state.status === "ok") return <Outlet context={{ user: state.user }} />;

    const screens = {
        forbidden: { icon: Ban, tone: "text-red-500 bg-red-100", title: "ไม่มีสิทธิ์เข้าถึง", text: "หน้านี้สำหรับผู้ดูแลระบบเท่านั้น", to: "/", cta: "กลับหน้าแรก" },
        mfa: { icon: ShieldAlert, tone: "text-orange-500 bg-orange-100", title: "ต้องเปิดใช้ MFA ก่อน", text: "บัญชีแอดมินต้องเปิดการยืนยันตัวตนสองชั้นก่อนเข้าหลังบ้าน", to: "/mfa-setup", cta: "ไปตั้งค่า MFA" },
        error: { icon: ShieldAlert, tone: "text-gray-500 bg-gray-100", title: "เกิดข้อผิดพลาด", text: "ไม่สามารถตรวจสอบสิทธิ์ได้ กรุณาลองใหม่", to: "/admin", cta: "ลองอีกครั้ง" },
    };
    const sc = screens[state.status];
    const Icon = sc.icon;
    return (
        <div className="grid min-h-screen place-items-center bg-gray-50 p-6">
            <div className="max-w-sm rounded-3xl bg-white p-8 text-center shadow-sm border border-gray-100">
                <span className={`mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full ${sc.tone}`}><Icon size={30} /></span>
                <h1 className="text-xl font-bold text-gray-800">{sc.title}</h1>
                <p className="mt-2 text-sm leading-6 text-gray-500">{sc.text}</p>
                <a href={sc.to} className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl bg-orange-500 text-sm font-semibold text-white hover:bg-orange-600">{sc.cta}</a>
                <Link to="/login" className="mt-3 inline-block text-sm text-gray-400 hover:text-orange-500">เข้าสู่ระบบด้วยบัญชีอื่น</Link>
            </div>
        </div>
    );
}