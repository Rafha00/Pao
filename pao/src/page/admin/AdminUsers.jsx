
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useOutletContext } from "react-router-dom";

import {
    Search, X, Lock, ShieldCheck, Users, UserRound,
    Mail, Phone, CalendarDays, Crown, UserCog,
    Ban, CheckCircle2, RefreshCw, Clock3,
    History, ChevronRight, ShieldAlert, Sparkles,
    SlidersHorizontal, ArrowRight, KeyRound,
    UserCheck, MailCheck, CircleAlert,
} from "lucide-react";

import {
    adminUsersAPI,
    adminUserAPI,
    adminSetRoleAPI,
    adminSetStatusAPI,
    adminUnlockAPI,
} from "../../api/adminApi";

import NoticeModal from "../../components/NoticeModal";

import {
    Badge,
    Pager,
    Spinner,
    apiError,
    describeLog,
    fmtDate,
    ROLE_LABELS,
} from "./ui";

/* ================= CONFIG ================= */

const ROLE_KEYS = ["customer", "staff", "manager", "admin"];

const ROLE_TONE = {
    customer: "gray",
    staff: "blue",
    manager: "amber",
    admin: "orange",
};

const ROLE_ICON = {
    customer: UserRound,
    staff: UserCheck,
    manager: UserCog,
    admin: Crown,
};

const isLocked = (u) =>
    u.locked_until && new Date(u.locked_until) > new Date();

const ACTIONS = {
    "status:off": {
        label: "ระงับบัญชี",
        type: "danger",
        title: "ระงับบัญชีนี้?",
        text: (n) =>
            `${n} จะถูกออกจากระบบทุกอุปกรณ์ทันที และจะเห็นป้ายแจ้งเตือนว่าบัญชีถูกระงับ`,
        done: "ระงับบัญชีเรียบร้อย",
        run: (id) => adminSetStatusAPI(id, false),
    },

    "status:on": {
        label: "เปิดใช้งานบัญชี",
        type: "warning",
        title: "เปิดใช้งานบัญชีอีกครั้ง?",
        text: (n) => `${n} จะกลับมาเข้าสู่ระบบได้ตามปกติ`,
        done: "เปิดใช้งานบัญชีเรียบร้อย",
        run: (id) => adminSetStatusAPI(id, true),
    },

    unlock: {
        label: "ปลดล็อก",
        type: "warning",
        title: "ปลดล็อกบัญชี?",
        text: (n) => `ล้างการล็อกและจำนวนครั้งที่กรอกรหัสผ่านผิดของ ${n}`,
        done: "ปลดล็อกบัญชีเรียบร้อย",
        run: (id) => adminUnlockAPI(id),
    },
};

const getAction = (key) => {
    if (key.startsWith("role:")) {
        const role = key.slice(5);

        if (!ROLE_KEYS.includes(role)) return null;

        const demote = role === "customer";
        const name = ROLE_LABELS[role];

        return {
            label: demote ? "ถอนสิทธิ์หลังบ้าน" : `เปลี่ยนเป็น${name}`,
            type: demote ? "danger" : "warning",
            title: `เปลี่ยนบทบาทเป็น${name}?`,
            text: (n) =>
                demote
                    ? `${n} จะกลายเป็นลูกค้าธรรมดาและเข้าหลังบ้านไม่ได้อีก`
                    : `${n} จะเข้าหลังบ้านได้ตามสิทธิ์ของบทบาท${name} (ต้องเปิด MFA ก่อน) การกระทำนี้จะถูกบันทึกประวัติ`,
            done: `เปลี่ยนบทบาทเป็น${name}เรียบร้อย`,
            run: (id) => adminSetRoleAPI(id, role),
        };
    }

    return ACTIONS[key] || null;
};

/* ================= HELPERS ================= */

function Avatar({ name, size = "md" }) {
    const initial = (name || "U").trim().charAt(0).toUpperCase();

    return (
        <div className={`flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 font-extrabold text-white shadow-lg shadow-orange-500/15 ${
            size === "lg" ? "h-16 w-16 text-2xl" : "h-11 w-11 text-sm"
        }`}>
            {initial}
        </div>
    );
}

function StatusChip({ children, color = "gray", icon: Icon }) {
    const colors = {
        green: "bg-emerald-50 text-emerald-700 ring-emerald-100",
        red: "bg-red-50 text-red-600 ring-red-100",
        amber: "bg-amber-50 text-amber-700 ring-amber-100",
        blue: "bg-blue-50 text-blue-700 ring-blue-100",
        gray: "bg-slate-100 text-slate-600 ring-slate-200",
    };

    return (
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${colors[color]}`}>
            {Icon && <Icon size={11} />}
            {children}
        </span>
    );
}

function UserBadges({ u }) {
    return (
        <div className="flex flex-wrap gap-1.5">
            <StatusChip
                color={u.is_active ? "green" : "red"}
                icon={u.is_active ? CheckCircle2 : Ban}
            >
                {u.is_active ? "ใช้งานอยู่" : "ถูกระงับ"}
            </StatusChip>

            {isLocked(u) && (
                <StatusChip color="red" icon={Lock}>
                    ถูกล็อก
                </StatusChip>
            )}

            {!u.email_verified_at && (
                <StatusChip color="amber" icon={Mail}>
                    ยังไม่ยืนยันอีเมล
                </StatusChip>
            )}

            {u.mfa_enabled && (
                <StatusChip color="blue" icon={ShieldCheck}>
                    MFA
                </StatusChip>
            )}
        </div>
    );
}

/* ================= USER MODAL ================= */

function UserModal({ userId, me, onClose, onChanged }) {
    const [detail, setDetail] = useState(null);
    const [loadError, setLoadError] = useState("");
    const [dialog, setDialog] = useState(null);
    const [busy, setBusy] = useState(false);
    const [roleDraft, setRoleDraft] = useState("");
    const [loading, setLoading] = useState(true);

    const closeRef = useRef(null);

    const load = useCallback(async () => {
        setLoading(true);
        setLoadError("");

        try {
            const result = await adminUserAPI(userId);
            setDetail(result);
            setRoleDraft(result?.user?.role || "");
        } catch (e) {
            setLoadError(apiError(e));
        } finally {
            setLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        closeRef.current?.focus();

        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = prev;
        };
    }, []);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === "Escape" && !dialog) onClose();
        };

        document.addEventListener("keydown", onKey);

        return () => document.removeEventListener("keydown", onKey);
    }, [dialog, onClose]);

    const u = detail?.user;
    const self = !!u && u.id === me.id;

    const act = dialog?.kind === "confirm"
        ? getAction(dialog.key)
        : null;

    const confirm = async () => {
        if (!act || busy || !u) return;

        setBusy(true);

        try {
            await act.run(u.id);

            setDialog({
                kind: "result",
                type: "success",
                title: act.done,
                autoCloseMs: 2800,
                message: `บัญชีของ ${u.full_name} ถูกอัปเดตแล้ว และบันทึกลงประวัติการกระทำ`,
            });

            await load();
            onChanged();
        } catch (e) {
            setDialog({
                kind: "result",
                type: "error",
                title: "ดำเนินการไม่สำเร็จ",
                message: apiError(e),
            });
        } finally {
            setBusy(false);
        }
    };

    const cancel = () => {
        setDialog({
            kind: "result",
            type: "info",
            title: "ยกเลิกการดำเนินการแล้ว",
            autoCloseMs: 1600,
            message: "ไม่มีการเปลี่ยนแปลงใด ๆ กับบัญชีนี้",
        });
    };

    const actionBtn = (key, danger = false, icon = null) => (
        <button
            type="button"
            disabled={self && key !== "unlock"}
            onClick={() => setDialog({ kind: "confirm", key })}
            className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
                danger
                    ? "border-red-100 bg-red-50 text-red-600 hover:bg-red-100"
                    : "border-slate-200 bg-white text-slate-700 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600"
            }`}
        >
            {icon}
            {ACTIONS[key].label}
        </button>
    );

    return createPortal(
        <>
            <div
                className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
                onMouseDown={(e) =>
                    e.target === e.currentTarget && !dialog && onClose()
                }
            >
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="จัดการผู้ใช้"
                    className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-[30px] border border-white/50 bg-[#f8fafc] shadow-2xl sm:rounded-[30px]"
                >
                    {/* Modal Header */}
                    <div className="relative overflow-hidden bg-[#172337] px-6 py-7 text-white sm:px-8">
                        <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-orange-500/20 blur-3xl" />

                        <div className="relative flex items-start justify-between gap-4">
                            <div className="flex min-w-0 items-center gap-4">
                                {u ? (
                                    <Avatar name={u.full_name} size="lg" />
                                ) : (
                                    <div className="h-16 w-16 animate-pulse rounded-2xl bg-white/10" />
                                )}

                                <div className="min-w-0">
                                    <div className="mb-2 flex items-center gap-2">
                                        <ShieldCheck size={14} className="text-orange-300" />
                                        <span className="text-[10px] font-bold tracking-[2px] text-orange-200">
                                            USER MANAGEMENT
                                        </span>
                                    </div>

                                    <h2 className="truncate text-lg font-extrabold sm:text-xl">
                                        {u?.full_name || "กำลังโหลดข้อมูล..."}
                                    </h2>

                                    <p className="mt-1 truncate text-xs text-slate-300">
                                        {u?.email || "Please wait"}
                                    </p>
                                </div>
                            </div>

                            <button
                                ref={closeRef}
                                type="button"
                                onClick={onClose}
                                aria-label="ปิด"
                                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/10 text-white transition hover:bg-white/20"
                            >
                                <X size={19} />
                            </button>
                        </div>
                    </div>

                    <div className="space-y-5 p-5 sm:p-8">

                        {loading && !u && (
                            <div className="rounded-2xl bg-white p-8">
                                <Spinner />
                            </div>
                        )}

                        {loadError && (
                            <div className="rounded-2xl border border-red-100 bg-red-50 p-5">
                                <div className="flex items-center gap-2 font-bold text-red-600">
                                    <CircleAlert size={18} />
                                    โหลดข้อมูลไม่สำเร็จ
                                </div>
                                <p className="mt-2 text-sm text-red-500">{loadError}</p>
                                <button
                                    onClick={load}
                                    className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-red-600"
                                >
                                    <RefreshCw size={15} />
                                    ลองอีกครั้ง
                                </button>
                            </div>
                        )}

                        {u && (
                            <>
                                {/* Status */}
                                <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                                    <div className="mb-4 flex items-center gap-2">
                                        <ShieldCheck size={18} className="text-orange-500" />
                                        <h3 className="text-sm font-extrabold text-slate-800">
                                            สถานะบัญชี
                                        </h3>
                                    </div>

                                    <UserBadges u={u} />
                                </section>

                                {/* Information */}
                                <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                                    <div className="mb-5 flex items-center gap-2">
                                        <UserRound size={18} className="text-orange-500" />
                                        <h3 className="text-sm font-extrabold text-slate-800">
                                            ข้อมูลผู้ใช้งาน
                                        </h3>
                                    </div>

                                    <div className="grid gap-5 sm:grid-cols-2">
                                        {[
                                            {
                                                label: "บทบาท",
                                                value: ROLE_LABELS[u.role] || u.role,
                                                icon: Crown,
                                            },
                                            {
                                                label: "เบอร์โทรศัพท์",
                                                value: u.phone || "ไม่ได้ระบุ",
                                                icon: Phone,
                                            },
                                            {
                                                label: "วันที่สมัคร",
                                                value: fmtDate(u.created_at),
                                                icon: CalendarDays,
                                            },
                                            {
                                                label: "ยืนยันอีเมลเมื่อ",
                                                value: fmtDate(u.email_verified_at),
                                                icon: MailCheck,
                                            },
                                        ].map((item) => {
                                            const Icon = item.icon;

                                            return (
                                                <div key={item.label} className="flex items-start gap-3">
                                                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-50 text-slate-500">
                                                        <Icon size={16} />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-[11px] font-medium text-slate-400">
                                                            {item.label}
                                                        </p>
                                                        <p className="mt-1 break-words text-sm font-bold text-slate-700">
                                                            {item.value}
                                                        </p>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </section>

                                {/* Role */}
                                <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                                    <div className="mb-4 flex items-center gap-2">
                                        <Crown size={18} className="text-orange-500" />
                                        <h3 className="text-sm font-extrabold text-slate-800">
                                            จัดการบทบาท
                                        </h3>
                                    </div>

                                    <div className="flex flex-col gap-3 sm:flex-row">
                                        <select
                                            value={roleDraft}
                                            onChange={(e) => setRoleDraft(e.target.value)}
                                            disabled={self}
                                            aria-label="เลือกบทบาท"
                                            className="h-12 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-700 outline-none transition focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-100 disabled:opacity-50"
                                        >
                                            {ROLE_KEYS.map((r) => (
                                                <option key={r} value={r}>
                                                    {ROLE_LABELS[r]}
                                                </option>
                                            ))}
                                        </select>

                                        <button
                                            type="button"
                                            disabled={self || !roleDraft || roleDraft === u.role}
                                            onClick={() =>
                                                setDialog({
                                                    kind: "confirm",
                                                    key: `role:${roleDraft}`,
                                                })
                                            }
                                            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 text-sm font-bold text-white shadow-lg shadow-orange-500/20 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            <RefreshCw size={16} />
                                            เปลี่ยนบทบาท
                                        </button>
                                    </div>

                                    {self && (
                                        <p className="mt-3 text-xs text-amber-600">
                                            ไม่สามารถเปลี่ยนบทบาทของบัญชีตัวเองได้
                                        </p>
                                    )}
                                </section>

                                {/* Account Actions */}
                                <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                                    <div className="mb-4 flex items-center gap-2">
                                        <KeyRound size={18} className="text-orange-500" />
                                        <h3 className="text-sm font-extrabold text-slate-800">
                                            การจัดการบัญชี
                                        </h3>
                                    </div>

                                    {self && (
                                        <p className="mb-4 text-xs text-slate-400">
                                            นี่คือบัญชีของคุณ จึงไม่สามารถระงับหรือเปลี่ยนบทบาทตัวเองได้
                                        </p>
                                    )}

                                    <div className="flex flex-wrap gap-2">
                                        {u.is_active
                                            ? actionBtn("status:off", true, <Ban size={15} />)
                                            : actionBtn("status:on", false, <CheckCircle2 size={15} />)
                                        }

                                        {(isLocked(u) || u.failed_login_count > 0) &&
                                            actionBtn("unlock", false, <Lock size={15} />)
                                        }
                                    </div>
                                </section>

                                {/* History */}
                                <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                                    <div className="mb-5 flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-2">
                                            <History size={18} className="text-orange-500" />
                                            <h3 className="text-sm font-extrabold text-slate-800">
                                                ประวัติการกระทำ
                                            </h3>
                                        </div>

                                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-500">
                                            ล่าสุด
                                        </span>
                                    </div>

                                    {!detail.history?.length ? (
                                        <div className="py-7 text-center">
                                            <History size={28} className="mx-auto text-slate-200" />
                                            <p className="mt-3 text-sm text-slate-400">
                                                ยังไม่มีประวัติการกระทำ
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="relative space-y-4 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-px before:bg-slate-100">
                                            {detail.history.map((h) => (
                                                <div key={h.id} className="relative flex gap-3">
                                                    <div className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-4 border-white bg-orange-50 text-orange-500">
                                                        <Clock3 size={13} />
                                                    </div>

                                                    <div className="min-w-0 flex-1 rounded-xl bg-slate-50 p-3">
                                                        <p className="text-xs font-bold leading-6 text-slate-700">
                                                            {describeLog(h)}
                                                        </p>
                                                        <p className="mt-1 break-words text-[10px] leading-5 text-slate-400">
                                                            โดย {h.actor?.email || "ไม่ทราบ"} · {fmtDate(h.created_at)}
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </section>
                            </>
                        )}
                    </div>

                    <div className="border-t border-slate-100 bg-white px-5 py-4 sm:px-8">
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-full rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-600 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600"
                        >
                            ปิดหน้าต่าง
                        </button>
                    </div>
                </div>
            </div>

            {act && u && (
                <NoticeModal
                    type={act.type}
                    title={act.title}
                    message={act.text(u.full_name)}
                    confirmLabel={act.label}
                    cancelLabel="ยกเลิก"
                    busy={busy}
                    onConfirm={confirm}
                    onCancel={cancel}
                />
            )}

            {dialog?.kind === "result" && (
                <NoticeModal
                    type={dialog.type}
                    title={dialog.title}
                    message={dialog.message}
                    confirmLabel="ตกลง"
                    autoCloseMs={dialog.autoCloseMs}
                    onConfirm={() => setDialog(null)}
                />
            )}
        </>,
        document.body
    );
}

/* ================= MAIN PAGE ================= */

export default function AdminUsers() {
    const { user: me } = useOutletContext();

    const [filters, setFilters] = useState({
        q: "",
        role: "",
        status: "",
    });

    const [debouncedQ, setDebouncedQ] = useState("");
    const [page, setPage] = useState(1);
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [selected, setSelected] = useState(null);
    const [loading, setLoading] = useState(true);

    const closeModal = useCallback(() => setSelected(null), []);

    useEffect(() => {
        const t = setTimeout(() => {
            setDebouncedQ(filters.q);
            setPage(1);
        }, 400);

        return () => clearTimeout(t);
    }, [filters.q]);

    const load = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const result = await adminUsersAPI({
                q: debouncedQ || undefined,
                role: filters.role || undefined,
                status: filters.status || undefined,
                page,
                pageSize: 20,
            });

            setData(result);
        } catch (e) {
            setError(apiError(e));
        } finally {
            setLoading(false);
        }
    }, [debouncedQ, filters.role, filters.status, page]);

    useEffect(() => {
        load();
    }, [load]);

    const setFilter = (key) => (e) => {
        setFilters((f) => ({
            ...f,
            [key]: e.target.value,
        }));

        if (key !== "q") setPage(1);
    };

    const selectCls =
        "h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100";

    return (
        <div className="min-h-full space-y-7 pb-10">

            {/* ================= HEADER ================= */}

            <section className="relative overflow-hidden rounded-[28px] bg-[#172337] p-6 shadow-xl shadow-slate-900/10 sm:p-8">
                <div className="absolute -right-16 -top-28 h-72 w-72 rounded-full bg-orange-500/20 blur-[80px]" />
                <div className="absolute inset-0 opacity-[0.05]"
                    style={{
                        backgroundImage: "radial-gradient(#fff 1px, transparent 1px)",
                        backgroundSize: "22px 22px",
                    }}
                />

                <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                    <div>
                        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.07] px-3 py-1.5 text-[10px] font-bold tracking-[1.5px] text-orange-200">
                            <Users size={13} />
                            USER MANAGEMENT
                        </div>

                        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                            จัดการผู้ใช้งาน
                        </h1>

                        <p className="mt-3 max-w-xl text-sm leading-7 text-slate-300">
                            จัดการบัญชีผู้ใช้ ตรวจสอบสถานะ และกำหนดสิทธิ์การเข้าถึงระบบอย่างปลอดภัย
                        </p>
                    </div>

                    <div className="flex h-[76px] shrink-0 items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.07] px-5 backdrop-blur-md">
                        <div className="grid h-12 w-12 place-items-center rounded-xl bg-orange-500 text-white">
                            <UserRound size={23} />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold tracking-widest text-slate-400">
                                TOTAL RESULTS
                            </p>
                            <p className="mt-1 text-2xl font-extrabold text-white">
                                {data ? Number(data.total || 0).toLocaleString("th-TH") : "—"}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* ================= FILTERS ================= */}

            <section className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-5 flex items-center gap-2">
                    <div className="grid h-9 w-9 place-items-center rounded-xl bg-orange-50 text-orange-500">
                        <SlidersHorizontal size={17} />
                    </div>

                    <div>
                        <h2 className="text-sm font-extrabold text-slate-800">
                            ค้นหาและกรองข้อมูล
                        </h2>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                            ค้นหาจากชื่อ อีเมล หรือเบอร์โทรศัพท์
                        </p>
                    </div>
                </div>

                <div className="grid gap-3 lg:grid-cols-[1fr_190px_190px]">
                    <div className="relative">
                        <Search
                            size={18}
                            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                            value={filters.q}
                            onChange={setFilter("q")}
                            maxLength={50}
                            aria-label="ค้นหาผู้ใช้"
                            placeholder="ค้นหาชื่อ อีเมล หรือเบอร์โทร..."
                            className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-100"
                        />
                    </div>

                    <select
                        value={filters.role}
                        onChange={setFilter("role")}
                        className={selectCls}
                        aria-label="กรองตามบทบาท"
                    >
                        <option value="">ทุกบทบาท</option>
                        {ROLE_KEYS.map((r) => (
                            <option key={r} value={r}>
                                {ROLE_LABELS[r]}
                            </option>
                        ))}
                    </select>

                    <select
                        value={filters.status}
                        onChange={setFilter("status")}
                        className={selectCls}
                        aria-label="กรองตามสถานะ"
                    >
                        <option value="">ทุกสถานะ</option>
                        <option value="active">ใช้งานอยู่</option>
                        <option value="inactive">ถูกระงับ</option>
                        <option value="locked">ถูกล็อก</option>
                        <option value="unverified">ยังไม่ยืนยันอีเมล</option>
                    </select>
                </div>

                {(filters.q || filters.role || filters.status) && (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                        <span className="text-xs text-slate-400">ตัวกรองที่ใช้:</span>

                        {filters.q && (
                            <StatusChip color="orange">
                                ค้นหา: {filters.q}
                            </StatusChip>
                        )}

                        {filters.role && (
                            <StatusChip color="blue">
                                {ROLE_LABELS[filters.role]}
                            </StatusChip>
                        )}

                        {filters.status && (
                            <StatusChip color="amber">
                                {filters.status}
                            </StatusChip>
                        )}

                        <button
                            onClick={() => {
                                setFilters({ q: "", role: "", status: "" });
                                setDebouncedQ("");
                                setPage(1);
                            }}
                            className="ml-auto text-xs font-bold text-orange-500 hover:text-orange-600"
                        >
                            ล้างตัวกรอง
                        </button>
                    </div>
                )}
            </section>

            {/* ================= TABLE ================= */}

            <section className="overflow-hidden rounded-[24px] border border-slate-100 bg-white shadow-sm">

                <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
                    <div>
                        <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-800">
                            <Users size={19} className="text-orange-500" />
                            รายชื่อผู้ใช้งาน
                        </h2>
                        <p className="mt-1 text-xs text-slate-400">
                            จัดการข้อมูลและสิทธิ์ของบัญชีแต่ละรายการ
                        </p>
                    </div>

                    <div className="inline-flex w-fit items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500">
                        <ActivityIcon />
                        {loading ? "กำลังโหลด..." : "ข้อมูลผู้ใช้งาน"}
                    </div>
                </div>

                {error && (
                    <div className="m-5 flex flex-col gap-3 rounded-xl border border-red-100 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm text-red-600">{error}</p>
                        <button
                            onClick={load}
                            className="inline-flex items-center gap-2 text-sm font-bold text-red-600"
                        >
                            <RefreshCw size={15} />
                            ลองอีกครั้ง
                        </button>
                    </div>
                )}

                {loading && !data ? (
                    <div className="p-10">
                        <Spinner />
                    </div>
                ) : data ? (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[760px] text-left text-sm">
                                <thead>
                                    <tr className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                        <th className="px-6 py-4">ผู้ใช้งาน</th>
                                        <th className="px-5 py-4">บทบาท</th>
                                        <th className="px-5 py-4">สถานะบัญชี</th>
                                        <th className="px-5 py-4">วันที่สมัคร</th>
                                        <th className="px-5 py-4 text-right">จัดการ</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-100">
                                    {data.users.map((u) => {
                                        const RoleIcon = ROLE_ICON[u.role] || UserRound;

                                        return (
                                            <tr
                                                key={u.id}
                                                className="group transition-colors hover:bg-orange-50/30"
                                            >
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <Avatar name={u.full_name} />

                                                        <div className="min-w-0">
                                                            <p className="flex flex-wrap items-center gap-2 font-bold text-slate-800">
                                                                <span className="max-w-[220px] truncate">
                                                                    {u.full_name}
                                                                </span>

                                                                {u.id === me.id && (
                                                                    <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[9px] font-bold text-orange-600">
                                                                        คุณ
                                                                    </span>
                                                                )}
                                                            </p>

                                                            <p className="mt-1 max-w-[240px] truncate text-xs text-slate-400">
                                                                {u.email}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="px-5 py-4">
                                                    <Badge tone={ROLE_TONE[u.role] || "gray"}>
                                                        <RoleIcon size={12} className="mr-1 inline" />
                                                        {ROLE_LABELS[u.role] || u.role}
                                                    </Badge>
                                                </td>

                                                <td className="px-5 py-4">
                                                    <UserBadges u={u} />
                                                </td>

                                                <td className="px-5 py-4 whitespace-nowrap text-xs font-medium text-slate-500">
                                                    {fmtDate(u.created_at)}
                                                </td>

                                                <td className="px-5 py-4 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelected(u.id)}
                                                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-600 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600"
                                                    >
                                                        จัดการ
                                                        <ChevronRight size={14} />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}

                                    {data.users.length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="px-6 py-20 text-center">
                                                <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-slate-50 text-slate-300">
                                                    <Search size={28} />
                                                </div>

                                                <p className="mt-4 font-bold text-slate-700">
                                                    ไม่พบผู้ใช้งาน
                                                </p>

                                                <p className="mt-1 text-xs text-slate-400">
                                                    ลองเปลี่ยนคำค้นหาหรือตัวกรองอีกครั้ง
                                                </p>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="border-t border-slate-100">
                            <Pager
                                page={data.page}
                                pageSize={data.pageSize}
                                total={data.total}
                                onChange={setPage}
                            />
                        </div>
                    </>
                ) : null}
            </section>

            {/* ================= MODAL ================= */}

            {selected && (
                <UserModal
                    userId={selected}
                    me={me}
                    onClose={closeModal}
                    onChanged={load}
                />
            )}
        </div>
    );
}

function ActivityIcon() {
    return <Sparkles size={14} className="text-orange-400" />;
}
