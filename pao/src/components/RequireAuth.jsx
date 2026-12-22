import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { meAPI } from "../api/adminApi";

// ครอบหน้าที่ต้อง login (ตะกร้า คำสั่งซื้อ) ถ้ายังไม่ login จะพาไปหน้า login แล้วกลับมาที่หน้าเดิม
// (เพื่อ UX เท่านั้น backend ตรวจสิทธิ์ทุก request อยู่แล้ว)
export default function RequireAuth({ children }) {
    const navigate = useNavigate();
    const location = useLocation();
    const [ready, setReady] = useState(false);

    useEffect(() => {
        let alive = true;
        meAPI()
            .then(() => alive && setReady(true))
            .catch((err) => {
                if (!alive) return;
                const s = err?.response?.status;
                if (s === 401 || (s === 403 && err.response.data?.mfa_required)) navigate("/login", { replace: true, state: { from: location } });
                else setReady(true);
            });
        return () => { alive = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!ready) return <div className="grid min-h-screen place-items-center bg-[#f8f6f1] text-[#1a2b22]/40"><Loader2 className="animate-spin" size={28} /></div>;
    return children;
}