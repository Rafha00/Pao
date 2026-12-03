import { useEffect, useState } from "react";
import { Users, UserCheck, MailWarning, ShieldCheck, Lock, Crown } from "lucide-react";
import { adminStatsAPI } from "../../api/adminApi";
import { Spinner, apiError } from "./ui";

const cards = [
    { key: "total", label: "ผู้ใช้ทั้งหมด", icon: Users, tone: "bg-orange-100 text-orange-600" },
    { key: "active", label: "บัญชีที่ใช้งานอยู่", icon: UserCheck, tone: "bg-green-100 text-green-600" },
    { key: "unverified", label: "ยังไม่ยืนยันอีเมล", icon: MailWarning, tone: "bg-amber-100 text-amber-600" },
    { key: "mfa", label: "เปิดใช้ MFA", icon: ShieldCheck, tone: "bg-blue-100 text-blue-600" },
    { key: "locked", label: "ถูกล็อกอยู่ตอนนี้", icon: Lock, tone: "bg-red-100 text-red-600" },
    { key: "admins", label: "ผู้ดูแลระบบ", icon: Crown, tone: "bg-purple-100 text-purple-600" },
];

export default function AdminDashboard() {
    const [data, setData] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        adminStatsAPI().then(setData).catch((e) => setError(apiError(e)));
    }, []);

    return (
        <div>
            <h1 className="text-2xl font-bold">ภาพรวม</h1>
            <p className="mt-1 text-sm text-gray-400">สรุปสถานะบัญชีผู้ใช้ในระบบ</p>

            {error && <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-600" role="alert">{error}</p>}
            {!data && !error && <Spinner />}

            {data && (
                <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {cards.map(({ key, label, icon: Icon, tone }) => (
                        <div key={key} className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                            <span className={`grid h-12 w-12 place-items-center rounded-xl ${tone}`}><Icon size={22} /></span>
                            <div>
                                <p className="text-3xl font-bold leading-none">{Number(data[key] ?? 0).toLocaleString("th-TH")}</p>
                                <p className="mt-1.5 text-sm text-gray-500">{label}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}