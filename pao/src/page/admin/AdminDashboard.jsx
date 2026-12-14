
import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";

import {
    Users,
    UserCheck,
    MailWarning,
    ShieldCheck,
    Lock,
    Crown,
    ScrollText,
    ArrowUpRight,
    Activity,
    RefreshCw,
    Sparkles,
    Shield,
    Clock3,
    LayoutDashboard,
} from "lucide-react";

import { adminStatsAPI } from "../../api/adminApi";
import { apiError, ROLE_LABELS } from "./Ui";

const cards = [
    {
        key: "total",
        label: "ผู้ใช้ทั้งหมด",
        subtitle: "บัญชีในระบบทั้งหมด",
        icon: Users,
        tone: "orange",
    },
    {
        key: "active",
        label: "บัญชีที่ใช้งานอยู่",
        subtitle: "บัญชีที่พร้อมใช้งาน",
        icon: UserCheck,
        tone: "green",
    },
    {
        key: "unverified",
        label: "ยังไม่ยืนยันอีเมล",
        subtitle: "รอดำเนินการยืนยัน",
        icon: MailWarning,
        tone: "amber",
    },
    {
        key: "mfa",
        label: "เปิดใช้ MFA",
        subtitle: "บัญชีที่เปิดความปลอดภัย 2 ชั้น",
        icon: ShieldCheck,
        tone: "blue",
    },
    {
        key: "locked",
        label: "ถูกล็อกอยู่ตอนนี้",
        subtitle: "บัญชีที่ไม่สามารถเข้าสู่ระบบ",
        icon: Lock,
        tone: "red",
    },
    {
        key: "admins",
        label: "ผู้ดูแลระบบ",
        subtitle: "บัญชีระดับ Administrator",
        icon: Crown,
        tone: "purple",
    },
];

const toneStyles = {
    orange: {
        icon: "bg-orange-50 text-orange-600",
        line: "bg-orange-500",
        glow: "group-hover:shadow-orange-100",
        decoration: "bg-orange-100/50",
    },
    green: {
        icon: "bg-emerald-50 text-emerald-600",
        line: "bg-emerald-500",
        glow: "group-hover:shadow-emerald-100",
        decoration: "bg-emerald-100/50",
    },
    amber: {
        icon: "bg-amber-50 text-amber-600",
        line: "bg-amber-500",
        glow: "group-hover:shadow-amber-100",
        decoration: "bg-amber-100/50",
    },
    blue: {
        icon: "bg-blue-50 text-blue-600",
        line: "bg-blue-500",
        glow: "group-hover:shadow-blue-100",
        decoration: "bg-blue-100/50",
    },
    red: {
        icon: "bg-rose-50 text-rose-600",
        line: "bg-rose-500",
        glow: "group-hover:shadow-rose-100",
        decoration: "bg-rose-100/50",
    },
    purple: {
        icon: "bg-purple-50 text-purple-600",
        line: "bg-purple-500",
        glow: "group-hover:shadow-purple-100",
        decoration: "bg-purple-100/50",
    },
};

function Stats() {
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    const loadStats = async () => {
        setLoading(true);
        setError("");

        try {
            const result = await adminStatsAPI();
            setData(result);
        } catch (e) {
            setError(apiError(e));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadStats();
    }, []);

    if (loading) {
        return (
            <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {cards.map((card) => (
                    <div
                        key={card.key}
                        className="animate-pulse rounded-[24px] border border-slate-100 bg-white p-6"
                    >
                        <div className="flex items-center gap-4">
                            <div className="h-14 w-14 rounded-2xl bg-slate-100" />
                            <div className="flex-1">
                                <div className="h-7 w-20 rounded-lg bg-slate-100" />
                                <div className="mt-3 h-3 w-32 rounded bg-slate-100" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    if (error) {
        return (
            <div className="mt-7 rounded-[24px] border border-red-100 bg-white p-7 shadow-sm">
                <div className="flex flex-col items-center py-5 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
                        <Activity size={28} />
                    </div>

                    <h3 className="mt-5 text-lg font-bold text-slate-800">
                        ไม่สามารถโหลดข้อมูลได้
                    </h3>

                    <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                        {error}
                    </p>

                    <button
                        onClick={loadStats}
                        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/20 transition hover:-translate-y-0.5 hover:bg-orange-600"
                    >
                        <RefreshCw size={16} />
                        ลองอีกครั้ง
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {cards.map(({ key, label, subtitle, icon: Icon, tone }, index) => {
                const style = toneStyles[tone];

                return (
                    <div
                        key={key}
                        style={{ animationDelay: `${index * 70}ms` }}
                        className={`group relative overflow-hidden rounded-[24px] border border-slate-100 bg-white p-5 shadow-[0_4px_20px_rgba(15,23,42,0.025)] transition-all duration-300 hover:-translate-y-1 hover:border-orange-100 hover:shadow-xl ${style.glow} animate-[dashboardIn_.5s_ease-out_both] sm:p-6`}
                    >
                        {/* Decoration */}
                        <div className={`pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full ${style.decoration} opacity-50 blur-2xl transition-transform duration-500 group-hover:scale-150`} />

                        <div className="relative flex items-start justify-between gap-3">
                            <div>
                                <p className="text-sm font-semibold text-slate-500">
                                    {label}
                                </p>

                                <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-800 sm:text-[34px]">
                                    {Number(data?.[key] ?? 0).toLocaleString("th-TH")}
                                </p>

                                <p className="mt-2 text-xs text-slate-400">
                                    {subtitle}
                                </p>
                            </div>

                            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${style.icon} transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3`}>
                                <Icon size={23} strokeWidth={1.8} />
                            </div>
                        </div>

                        <div className="mt-6 h-1 overflow-hidden rounded-full bg-slate-100">
                            <div className={`h-full w-1/3 rounded-full ${style.line} opacity-70 transition-all duration-500 group-hover:w-full`} />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

export default function AdminDashboard() {
    const { user, permissions = [] } = useOutletContext();

    const canUsers = permissions.includes("users.manage");
    const canAudit = permissions.includes("audit.view");

    const currentDate = new Intl.DateTimeFormat("th-TH", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    }).format(new Date());

    return (
        <div className="min-h-full pb-10">

            {/* ================= WELCOME HEADER ================= */}

            <section className="relative overflow-hidden rounded-[28px] bg-[#172337] p-6 shadow-xl shadow-slate-900/10 sm:p-8 lg:p-9">

                {/* Background Decoration */}
                <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-orange-500/20 blur-[80px]" />

                <div className="pointer-events-none absolute -bottom-32 right-1/3 h-64 w-64 rounded-full bg-blue-500/10 blur-[80px]" />

                <div
                    className="pointer-events-none absolute inset-0 opacity-[0.06]"
                    style={{
                        backgroundImage:
                            "radial-gradient(#ffffff 1px, transparent 1px)",
                        backgroundSize: "22px 22px",
                    }}
                />

                <div className="relative flex flex-col justify-between gap-7 lg:flex-row lg:items-center">

                    <div>
                        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.07] px-3 py-1.5 text-[11px] font-bold tracking-wider text-orange-300">
                            <Sparkles size={13} />
                            ADMINISTRATION OVERVIEW
                        </div>

                        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-[34px]">
                            สวัสดี, {user?.full_name || "ผู้ใช้งาน"}
                            <span className="ml-2 inline-block">👋</span>
                        </h1>

                        <p className="mt-3 max-w-xl text-sm leading-7 text-slate-300">
                            ยินดีต้อนรับเข้าสู่ระบบจัดการหลังบ้าน
                            ตรวจสอบภาพรวมและจัดการระบบของคุณได้จากที่นี่
                        </p>

                        <div className="mt-6 flex flex-wrap items-center gap-3">

                            <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.07] px-3 py-2 text-xs font-medium text-slate-300">
                                <ShieldCheck size={15} className="text-emerald-400" />
                                ระบบรักษาความปลอดภัยเปิดใช้งาน
                            </div>

                            <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.07] px-3 py-2 text-xs font-medium text-slate-300">
                                <Crown size={14} className="text-orange-300" />
                                {ROLE_LABELS[user?.role] || user?.role}
                            </div>

                        </div>
                    </div>

                    {/* Date Card */}
                    <div className="flex shrink-0 items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur-md sm:min-w-[230px]">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-500 text-white shadow-lg shadow-orange-500/20">
                            <Clock3 size={23} />
                        </div>

                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-slate-400">
                                TODAY
                            </p>

                            <p className="mt-1 text-sm font-bold text-white">
                                {currentDate}
                            </p>

                            <p className="mt-1 text-[10px] text-emerald-400">
                                ● Backoffice Session Active
                            </p>
                        </div>
                    </div>

                </div>
            </section>

            {/* ================= SECTION TITLE ================= */}

            <div className="mt-9 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">

                <div>
                    <div className="flex items-center gap-2">
                        <div className="h-6 w-1 rounded-full bg-orange-500" />

                        <h2 className="text-lg font-extrabold tracking-tight text-slate-800">
                            {canUsers ? "ภาพรวมระบบ" : "เมนูสำหรับคุณ"}
                        </h2>
                    </div>

                    <p className="mt-2 pl-3 text-xs leading-5 text-slate-400">
                        {canUsers
                            ? "สรุปสถานะบัญชีและความปลอดภัยของผู้ใช้งาน"
                            : `คุณเข้าสู่ระบบในบทบาท ${ROLE_LABELS[user?.role] || user?.role} `}
                    </p>
                </div>

                {canUsers && (
                    <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-400">
                        <Activity size={15} className="text-emerald-500" />
                        Account Statistics
                    </div>
                )}
            </div>

            {/* ================= STATS ================= */}

            {canUsers ? (
                <Stats />
            ) : (
                <div className="mt-7 grid gap-5 lg:grid-cols-2">

                    <div className="relative overflow-hidden rounded-[24px] border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
                        <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-orange-50 blur-2xl" />

                        <div className="relative">
                            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-500">
                                <LayoutDashboard size={27} />
                            </div>

                            <h3 className="mt-5 text-lg font-bold text-slate-800">
                                ยินดีต้อนรับสู่ Backoffice
                            </h3>

                            <p className="mt-2 text-sm leading-7 text-slate-500">
                                เมนูด้านข้างจะแสดงเฉพาะฟังก์ชันที่คุณได้รับอนุญาต
                                สามารถเริ่มต้นจัดการงานตามสิทธิ์ของบัญชีได้ทันที
                            </p>
                        </div>
                    </div>

                    {canAudit && (
                        <div className="relative overflow-hidden rounded-[24px] border border-slate-100 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-8">
                            <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-blue-50 blur-2xl" />

                            <div className="relative">
                                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                                    <ScrollText size={27} />
                                </div>

                                <h3 className="mt-5 text-lg font-bold text-slate-800">
                                    ประวัติการใช้งานระบบ
                                </h3>

                                <p className="mt-2 text-sm leading-7 text-slate-500">
                                    ตรวจสอบประวัติการดำเนินการของผู้ใช้งาน
                                    และติดตามกิจกรรมต่าง ๆ ภายในระบบ
                                </p>

                                <Link
                                    to="/admin/audit"
                                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#172337] px-5 py-3 text-sm font-bold text-white transition-all duration-300 hover:bg-orange-500"
                                >
                                    ดูประวัติการกระทำ
                                    <ArrowUpRight size={17} />
                                </Link>
                            </div>
                        </div>
                    )}

                </div>
            )}

            <style>{`
                @keyframes dashboardIn {
                    from {
                        opacity: 0;
                        transform: translateY(16px);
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
