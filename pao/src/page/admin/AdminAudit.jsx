
import { useEffect, useState } from "react";
import {
    ShieldCheck,
    History,
    Activity,
    Clock,
    Users,
    Search,
    Filter,
    RefreshCw,
    ChevronRight,
    ArrowUpRight,
    UserRound,
    Globe,
    Lock,
    FileSearch,
    CheckCircle2,
    AlertCircle,
    Fingerprint,
} from "lucide-react";

import { adminAuditAPI } from "../../api/adminApi";

import {
    ACTION_LABELS,
    Badge,
    Pager,
    Spinner,
    apiError,
    describeLog,
    fmtDate,
} from "./Ui";

/* =========================
   HELPERS
========================= */

const getInitials = (email = "") => {
    const name = email.split("@")[0] || "U";
    return name.slice(0, 2).toUpperCase();
};

const getActionStyle = (action) => {
    const value = String(action || "").toLowerCase();

    if (
        value.includes("delete") ||
        value.includes("suspend") ||
        value.includes("lock") ||
        value.includes("disable")
    ) {
        return {
            icon: Lock,
            color: "text-red-600",
            bg: "bg-red-50",
            border: "border-red-100",
        };
    }

    if (
        value.includes("role") ||
        value.includes("admin") ||
        value.includes("permission")
    ) {
        return {
            icon: ShieldCheck,
            color: "text-violet-600",
            bg: "bg-violet-50",
            border: "border-violet-100",
        };
    }

    if (
        value.includes("login") ||
        value.includes("verify") ||
        value.includes("unlock")
    ) {
        return {
            icon: CheckCircle2,
            color: "text-emerald-600",
            bg: "bg-emerald-50",
            border: "border-emerald-100",
        };
    }

    return {
        icon: Activity,
        color: "text-orange-600",
        bg: "bg-orange-50",
        border: "border-orange-100",
    };
};

const getActionCount = (logs) => {
    return logs.length.toLocaleString("th-TH");
};

/* =========================
   AVATAR
========================= */

function AuditAvatar({ email }) {
    return (
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#243954] to-[#172337] text-sm font-bold text-white shadow-sm">
            {getInitials(email)}
        </div>
    );
}

/* =========================
   ACTION BADGE
========================= */

function AuditAction({ log }) {
    const style = getActionStyle(log.action);
    const Icon = style.icon;

    return (
        <div className="flex items-center gap-2">
            <div
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border ${style.bg} ${style.color} ${style.border}`}
            >
                <Icon size={17} />
            </div>

            <div className="min-w-0">
                <div className="max-w-[260px]">
                    <Badge tone="orange">
                        {describeLog(log)}
                    </Badge>
                </div>
            </div>
        </div>
    );
}

/* =========================
   SKELETON
========================= */

function SkeletonCard() {
    return (
        <div className="animate-pulse rounded-2xl border border-gray-100 bg-white p-5">
            <div className="h-11 w-11 rounded-xl bg-gray-100" />
            <div className="mt-5 h-8 w-20 rounded-lg bg-gray-100" />
            <div className="mt-2 h-4 w-32 rounded bg-gray-100" />
        </div>
    );
}

function SkeletonTable() {
    return (
        <div className="animate-pulse space-y-5 p-6">
            {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                    <div className="h-11 w-11 rounded-2xl bg-gray-100" />
                    <div className="flex-1 space-y-2">
                        <div className="h-3 w-1/3 rounded bg-gray-100" />
                        <div className="h-3 w-1/2 rounded bg-gray-100" />
                    </div>
                    <div className="h-7 w-24 rounded-lg bg-gray-100" />
                </div>
            ))}
        </div>
    );
}

/* =========================
   MAIN PAGE
========================= */

export default function AdminAudit() {
    const [page, setPage] = useState(1);
    const [action, setAction] = useState("");
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    /* FETCH AUDIT LOG */

    const load = async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const result = await adminAuditAPI({
                page,
                pageSize: 20,
                action: action || undefined,
            });

            setData(result);
        } catch (e) {
            setError(apiError(e));
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        load();
    }, [page, action]);

    const logs = data?.logs || [];

    return (
        <div className="min-h-screen bg-[#f7f8fc] p-4 sm:p-6 lg:p-8">

            <div className="mx-auto max-w-7xl space-y-7">

                {/* =========================
                    HEADER
                ========================= */}

                <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">

                    <div>
                        <div className="mb-3 flex items-center gap-2">
                            <div className="grid h-9 w-9 place-items-center rounded-xl bg-orange-500 text-white shadow-lg shadow-orange-200">
                                <History size={19} />
                            </div>

                            <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-gray-400">
                                Administration / Audit Logs
                            </span>
                        </div>

                        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
                            ประวัติการกระทำ
                        </h1>

                        <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
                            ตรวจสอบประวัติการดำเนินการของผู้ดูแลระบบ
                            พร้อมรายละเอียดผู้ดำเนินการและบัญชีเป้าหมาย
                        </p>
                    </div>

                    <button
                        onClick={() => load(true)}
                        disabled={loading || refreshing}
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 text-sm font-bold text-gray-700 shadow-sm transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-600 disabled:opacity-50"
                    >
                        <RefreshCw
                            size={17}
                            className={refreshing ? "animate-spin" : ""}
                        />
                        รีเฟรชข้อมูล
                    </button>
                </div>

                {/* =========================
                    SECURITY BANNER
                ========================= */}

                <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-[#172337] via-[#253a56] to-[#354b68] p-6 text-white shadow-xl sm:p-8">

                    <div className="absolute -right-12 -top-24 h-64 w-64 rounded-full border-[35px] border-white/5" />

                    <div className="absolute -bottom-24 right-1/3 h-64 w-64 rounded-full bg-orange-500/10 blur-3xl" />

                    <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">

                        <div>
                            <div className="mb-3 flex items-center gap-2 text-orange-300">
                                <Fingerprint size={17} />

                                <span className="text-xs font-bold uppercase tracking-[0.18em]">
                                    Security & Audit Center
                                </span>
                            </div>

                            <h2 className="text-xl font-extrabold sm:text-2xl">
                                ระบบตรวจสอบประวัติการทำงาน
                            </h2>

                            <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100/70">
                                ทุกการดำเนินการของแอดมินจะถูกบันทึกไว้
                                เพื่อความโปร่งใส ตรวจสอบย้อนหลังได้
                                และเพิ่มความปลอดภัยให้กับระบบ
                            </p>
                        </div>

                        <div className="flex items-center gap-4 self-start rounded-2xl border border-white/10 bg-white/10 px-5 py-4 backdrop-blur-md sm:self-auto">

                            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-500 text-white shadow-lg shadow-orange-900/20">
                                <ShieldCheck size={24} />
                            </div>

                            <div>
                                <p className="font-extrabold">
                                    Audit Protected
                                </p>

                                <p className="mt-1 text-xs text-blue-100/60">
                                    บันทึกประวัติแบบตรวจสอบย้อนหลัง
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* =========================
                    STATISTICS
                ========================= */}

                <section>
                    <div className="mb-4">
                        <h2 className="text-lg font-extrabold text-gray-900">
                            ภาพรวมประวัติการทำงาน
                        </h2>

                        <p className="mt-1 text-xs text-gray-400">
                            Audit Activity Overview
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

                        {/* TOTAL */}

                        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                            <div className="flex items-center justify-between">
                                <div className="grid h-11 w-11 place-items-center rounded-xl bg-orange-50 text-orange-600">
                                    <History size={21} />
                                </div>

                                <ArrowUpRight size={18} className="text-gray-300" />
                            </div>

                            <p className="mt-5 text-3xl font-extrabold text-gray-900">
                                {data
                                    ? Number(data.total ?? 0).toLocaleString("th-TH")
                                    : "—"}
                            </p>

                            <p className="mt-1 text-sm font-semibold text-gray-500">
                                ประวัติทั้งหมด
                            </p>

                            <p className="mt-1 text-xs text-gray-400">
                                Total Audit Records
                            </p>
                        </div>

                        {/* CURRENT PAGE */}

                        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                            <div className="flex items-center justify-between">
                                <div className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-600">
                                    <Activity size={21} />
                                </div>

                                <ArrowUpRight size={18} className="text-gray-300" />
                            </div>

                            <p className="mt-5 text-3xl font-extrabold text-gray-900">
                                {data
                                    ? getActionCount(logs)
                                    : "—"}
                            </p>

                            <p className="mt-1 text-sm font-semibold text-gray-500">
                                รายการในหน้านี้
                            </p>

                            <p className="mt-1 text-xs text-gray-400">
                                Current Page Records
                            </p>
                        </div>

                        {/* FILTER */}

                        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                            <div className="flex items-center justify-between">
                                <div className="grid h-11 w-11 place-items-center rounded-xl bg-violet-50 text-violet-600">
                                    <Filter size={21} />
                                </div>

                                <ArrowUpRight size={18} className="text-gray-300" />
                            </div>

                            <p className="mt-5 text-xl font-extrabold text-gray-900">
                                {action
                                    ? ACTION_LABELS[action] || action
                                    : "ทั้งหมด"}
                            </p>

                            <p className="mt-1 text-sm font-semibold text-gray-500">
                                ตัวกรองปัจจุบัน
                            </p>

                            <p className="mt-1 text-xs text-gray-400">
                                Active Action Filter
                            </p>
                        </div>
                    </div>
                </section>

                {/* =========================
                    FILTER PANEL
                ========================= */}

                <section className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">

                    <div className="border-b border-gray-100 p-5 sm:p-6">

                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

                            <div className="flex items-center gap-3">
                                <div className="grid h-10 w-10 place-items-center rounded-xl bg-orange-50 text-orange-600">
                                    <Filter size={19} />
                                </div>

                                <div>
                                    <h2 className="font-extrabold text-gray-900">
                                        กรองประวัติการกระทำ
                                    </h2>

                                    <p className="mt-0.5 text-xs text-gray-400">
                                        เลือกประเภทการกระทำที่ต้องการตรวจสอบ
                                    </p>
                                </div>
                            </div>

                            <button
                                onClick={() => {
                                    setAction("");
                                    setPage(1);
                                }}
                                className="self-start rounded-xl border border-gray-200 px-4 py-2.5 text-xs font-bold text-gray-500 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-600 sm:self-auto"
                            >
                                ล้างตัวกรอง
                            </button>
                        </div>

                        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">

                            <div className="relative">
                                <Search
                                    size={18}
                                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                                />

                                <select
                                    value={action}
                                    onChange={(e) => {
                                        setAction(e.target.value);
                                        setPage(1);
                                    }}
                                    aria-label="กรองตามการกระทำ"
                                    className="h-12 w-full appearance-none rounded-xl border border-gray-200 bg-gray-50/50 pl-11 pr-10 text-sm font-medium text-gray-700 outline-none transition focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-100"
                                >
                                    <option value="">ทุกการกระทำ</option>

                                    {Object.entries(ACTION_LABELS).map(([k, v]) => (
                                        <option key={k} value={k}>
                                            {v}
                                        </option>
                                    ))}
                                </select>

                                <ChevronRight
                                    size={17}
                                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 rotate-90 text-gray-400"
                                />
                            </div>

                            <div className="flex h-12 items-center gap-2 rounded-xl border border-gray-100 bg-gray-50 px-4 text-xs font-semibold text-gray-500">
                                <Activity size={16} className="text-emerald-500" />
                                Audit Log
                            </div>
                        </div>
                    </div>

                    {/* =========================
                        TABLE HEADER
                    ========================= */}

                    <div className="flex flex-col justify-between gap-3 px-5 py-5 sm:flex-row sm:items-center sm:px-6">

                        <div>
                            <h2 className="text-lg font-extrabold text-gray-900">
                                รายการบันทึกกิจกรรม
                            </h2>

                            <p className="mt-1 text-xs text-gray-400">
                                ประวัติการดำเนินการของผู้ดูแลระบบ
                            </p>
                        </div>

                        <span className="inline-flex items-center gap-2 self-start rounded-full border border-gray-100 bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-500">
                            <span className="h-2 w-2 rounded-full bg-emerald-500" />
                            {data
                                ? `${Number(data.total).toLocaleString("th-TH")} รายการ`
                                : "กำลังโหลด"}
                        </span>
                    </div>

                    {/* ERROR */}

                    {error && (
                        <div
                            className="mx-5 mb-4 flex flex-col gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 sm:mx-6 sm:flex-row sm:items-center sm:justify-between"
                            role="alert"
                        >
                            <div className="flex items-center gap-2 text-sm text-red-600">
                                <AlertCircle size={18} />
                                {error}
                            </div>

                            <button
                                onClick={() => load()}
                                className="text-sm font-bold text-red-700 hover:underline"
                            >
                                ลองอีกครั้ง
                            </button>
                        </div>
                    )}

                    {/* LOADING */}

                    {loading && !data ? (
                        <SkeletonTable />
                    ) : data && (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[850px] text-left text-sm">

                                    <thead>
                                        <tr className="border-y border-gray-100 bg-[#f8fafc]">
                                            <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-400">
                                                วันและเวลา
                                            </th>

                                            <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-gray-400">
                                                ผู้ดำเนินการ
                                            </th>

                                            <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-gray-400">
                                                การกระทำ
                                            </th>

                                            <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-gray-400">
                                                บัญชีเป้าหมาย
                                            </th>

                                            <th className="hidden px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-400 lg:table-cell">
                                                IP Address
                                            </th>
                                        </tr>
                                    </thead>

                                    <tbody className="divide-y divide-gray-100">

                                        {logs.map((l) => (
                                            <tr
                                                key={l.id}
                                                className="group transition-colors hover:bg-orange-50/30"
                                            >

                                                {/* DATE */}

                                                <td className="whitespace-nowrap px-6 py-4">
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="grid h-9 w-9 place-items-center rounded-xl bg-gray-100 text-gray-500 transition group-hover:bg-orange-50 group-hover:text-orange-600">
                                                            <Clock size={17} />
                                                        </div>

                                                        <span className="text-xs font-semibold text-gray-600">
                                                            {fmtDate(l.created_at)}
                                                        </span>
                                                    </div>
                                                </td>

                                                {/* ACTOR */}

                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <AuditAvatar
                                                            email={l.actor?.email}
                                                        />

                                                        <div className="min-w-0">
                                                            <p className="max-w-[190px] truncate text-sm font-bold text-gray-800">
                                                                {l.actor?.email || "ไม่ระบุ"}
                                                            </p>

                                                            <p className="mt-1 text-[11px] text-gray-400">
                                                                ผู้ดำเนินการ
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* ACTION */}

                                                <td className="px-5 py-4">
                                                    <AuditAction log={l} />
                                                </td>

                                                {/* TARGET */}

                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600">
                                                            <UserRound size={17} />
                                                        </div>

                                                        <span className="max-w-[190px] truncate text-xs font-semibold text-gray-600">
                                                            {l.target?.email || "—"}
                                                        </span>
                                                    </div>
                                                </td>

                                                {/* IP */}

                                                <td className="hidden px-6 py-4 lg:table-cell">
                                                    <div className="inline-flex items-center gap-2 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2">
                                                        <Globe size={14} className="text-gray-400" />

                                                        <code className="text-xs text-gray-500">
                                                            {l.ip || "—"}
                                                        </code>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}

                                        {/* EMPTY */}

                                        {logs.length === 0 && (
                                            <tr>
                                                <td
                                                    colSpan={5}
                                                    className="px-6 py-20 text-center"
                                                >
                                                    <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-gray-100 text-gray-400">
                                                        <FileSearch size={28} />
                                                    </div>

                                                    <h3 className="mt-4 font-bold text-gray-700">
                                                        ยังไม่มีประวัติการกระทำ
                                                    </h3>

                                                    <p className="mt-1 text-sm text-gray-400">
                                                        ไม่พบข้อมูลในเงื่อนไขที่เลือก
                                                    </p>

                                                    {action && (
                                                        <button
                                                            onClick={() => {
                                                                setAction("");
                                                                setPage(1);
                                                            }}
                                                            className="mt-4 text-sm font-bold text-orange-600 hover:underline"
                                                        >
                                                            แสดงประวัติทั้งหมด
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* PAGINATION */}

                            <div className="border-t border-gray-100 px-4 py-4 sm:px-6">
                                <Pager
                                    page={data.page}
                                    pageSize={data.pageSize}
                                    total={data.total}
                                    onChange={setPage}
                                />
                            </div>
                        </>
                    )}
                </section>

                {/* =========================
                    FOOTER
                ========================= */}

                <div className="flex flex-col justify-between gap-2 border-t border-gray-200 pt-5 text-xs text-gray-400 sm:flex-row">
                    <p>Admin Management System</p>

                    <p className="flex items-center gap-1.5">
                        <ShieldCheck
                            size={14}
                            className="text-emerald-500"
                        />
                        Audit Trail & Security Monitoring
                    </p>
                </div>
            </div>
        </div>
    );
}
