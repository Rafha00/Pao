import { useEffect, useState } from "react";
import { MailWarning } from "lucide-react";
import { resendVerificationAPI } from "../../api/authApi";
import { EMAIL_RE, getErrorMessage } from "./AuthParts";

const COOLDOWN = 60;

// แสดงใน Login เมื่อรหัสผ่านถูกแต่ยังไม่ได้ยืนยันอีเมล
export default function UnverifiedNotice({ email }) {
    const [state, setState] = useState("idle"); // idle | sending | sent | error
    const [msg, setMsg] = useState("");
    const [cool, setCool] = useState(0);

    useEffect(() => {
        if (cool <= 0) return;
        const t = setTimeout(() => setCool((c) => c - 1), 1000);
        return () => clearTimeout(t);
    }, [cool]);

    const send = async () => {
        const value = email.trim().toLowerCase();
        if (cool > 0 || state === "sending") return;
        if (!EMAIL_RE.test(value)) return;
        setState("sending");
        try {
            await resendVerificationAPI(value);
            setState("sent");
            setMsg("ส่งลิงก์ยืนยันแล้ว กรุณาตรวจสอบกล่องจดหมาย (รวมถึงสแปม)");
            setCool(COOLDOWN);
        } catch (err) {
            setState("error");
            setMsg(getErrorMessage(err, "resend"));
        }
    };

    return (
        <div role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <div className="flex items-start gap-3">
                <MailWarning size={19} className="mt-0.5 shrink-0 text-amber-600" />
                <div className="min-w-0">
                    <p className="font-semibold">ยังไม่ได้ยืนยันอีเมล</p>
                    <p className="mt-1 leading-6 text-amber-800/80">
                        เราส่งลิงก์ยืนยันไปที่อีเมลของคุณตอนสมัครแล้ว กดลิงก์นั้นก่อน จึงจะเข้าสู่ระบบได้
                    </p>
                    {msg && <p className={`mt-2 text-xs ${state === "error" ? "text-red-600" : "text-green-700"}`}>{msg}</p>}
                    <button
                        type="button"
                        onClick={send}
                        disabled={cool > 0 || state === "sending"}
                        className="mt-3 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60 disabled:cursor-not-allowed transition"
                    >
                        {state === "sending" ? "กำลังส่ง..." : cool > 0 ? `ส่งอีกครั้งได้ใน ${cool} วินาที` : "ส่งอีเมลยืนยันอีกครั้ง"}
                    </button>
                </div>
            </div>
        </div>
    );
}