import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import NoticeModal from "./NoticeModal";
import { meAPI } from "../api/adminApi";

// วางไว้ครั้งเดียวที่รากของแอป (ใน Router แต่อยู่นอก Routes)
// 1) ฟังเหตุการณ์ "auth:suspended" ที่ axios interceptor ส่งมา แล้วแสดง popup ว่าบัญชีถูกระงับ
// 2) ตรวจสถานะเซสชันเป็นระยะ (ทุก 60 วินาที และเมื่อกลับมาที่แท็บ) เฉพาะผู้ที่ login อยู่
//    เพื่อให้ผู้ที่ถูกระงับเห็น popup ใกล้เคียงเวลาจริง ไม่ต้องรอกดทำอะไรก่อน
export default function SessionNotifier() {
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const shown = useRef(false);

    useEffect(() => {
        const onSuspended = () => {
            if (shown.current) return;
            shown.current = true;
            try { localStorage.removeItem("user"); } catch { /* ignore */ }
            setOpen(true);
        };
        window.addEventListener("auth:suspended", onSuspended);
        return () => window.removeEventListener("auth:suspended", onSuspended);
    }, []);

    useEffect(() => {
        const check = () => {
            if (document.visibilityState !== "visible" || shown.current) return;
            let loggedIn = false;
            try { loggedIn = !!localStorage.getItem("user"); } catch { /* ignore */ }
            if (loggedIn) meAPI().catch(() => {}); // ถ้าถูกระงับ interceptor จะส่งเหตุการณ์ให้เอง
        };
        const id = setInterval(check, 60 * 1000);
        document.addEventListener("visibilitychange", check);
        return () => {
            clearInterval(id);
            document.removeEventListener("visibilitychange", check);
        };
    }, []);

    if (!open) return null;
    return (
        <NoticeModal
            type="danger"
            title="บัญชีของคุณถูกระงับ"
            message="ผู้ดูแลระบบได้ระงับบัญชีนี้ และคุณถูกออกจากระบบแล้ว หากคิดว่าเกิดข้อผิดพลาด กรุณาติดต่อผู้ดูแลระบบ"
            confirmLabel="รับทราบ"
            onConfirm={() => {
                shown.current = false;
                setOpen(false);
                navigate("/login", { replace: true });
            }}
        />
    );
}