import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useOutletContext } from "react-router-dom";
import { Search, X, Lock, ShieldCheck } from "lucide-react";
import {
    adminUsersAPI, adminUserAPI, adminSetRoleAPI, adminSetStatusAPI, adminUnlockAPI,
} from "../../api/adminApi";
import { Badge, Pager, Spinner, apiError, describeLog, fmtDate } from "./ui";

const ROLE_LABEL = { customer: "ลูกค้า", admin: "แอดมิน" };
const isLocked = (u) => u.locked_until && new Date(u.locked_until) > new Date();

function UserBadges({ u }) {
    return (
        <div className="flex flex-wrap gap-1.5">
            <Badge tone={u.is_active ? "green" : "red"}>{u.is_active ? "ใช้งานอยู่" : "ถูกระงับ"}</Badge>
            {isLocked(u) && <Badge tone="red">ถูกล็อก</Badge>}
            {!u.email_verified_at && <Badge tone="amber">ยังไม่ยืนยันอีเมล</Badge>}
            {u.mfa_enabled && <Badge tone="blue">MFA</Badge>}
        </div>
    );
}

/* ---------------- หน้าต่างจัดการผู้ใช้ ---------------- */
function UserModal({ userId, me, onClose, onChanged }) {
    const [detail, setDetail] = useState(null);
    const [pending, setPending] = useState(null); // { kind, value, text }
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const closeRef = useRef(null);

    const load = useCallback(() => {
        adminUserAPI(userId).then(setDetail).catch((e) => setError(apiError(e)));
    }, [userId]);
    useEffect(load, [load]);

    useEffect(() => {
        closeRef.current?.focus();
        const onKey = (e) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
    }, [onClose]);

    const u = detail?.user;
    const self = u && u.id === me.id;

    const run = async () => {
        if (!pending || busy) return;
        setBusy(true);
        setError("");
        try {
            if (pending.kind === "role") await adminSetRoleAPI(u.id, pending.value);
            if (pending.kind === "status") await adminSetStatusAPI(u.id, pending.value);
            if (pending.kind === "unlock") await adminUnlockAPI(u.id);
            setPending(null);
            load();
            onChanged();
        } catch (e) {
            setError(apiError(e));
        } finally {
            setBusy(false);
        }
    };

    const Action = ({ kind, value, text, children, danger }) => (
        <button
            type="button" disabled={self && kind !== "unlock"} onClick={() => setPending({ kind, value, text })}
            className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                danger ? "border-red-200 text-red-600 hover:bg-red-50" : "border-gray-200 text-gray-700 hover:bg-gray-50"
            }`}
        >
            {children}
        </button>
    );

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div role="dialog" aria-modal="true" aria-label="จัดการผู้ใช้" className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
                <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                        <h2 className="truncate text-xl font-bold">{u?.full_name || "..."}</h2>
                        <p className="truncate text-sm text-gray-400">{u?.email}</p>
                    </div>
                    <button ref={closeRef} onClick={onClose} aria-label="ปิด" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-gray-400 hover:bg-gray-100"><X size={18} /></button>
                </div>

                {!u && !error && <Spinner />}
                {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600" role="alert">{error}</p>}

                {u && (
                    <>
                        <div className="mt-4"><UserBadges u={u} /></div>
                        <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                            <div><dt className="text-gray-400">บทบาท</dt><dd className="font-medium">{ROLE_LABEL[u.role] || u.role}</dd></div>
                            <div><dt className="text-gray-400">เบอร์โทร</dt><dd className="font-medium">{u.phone || "—"}</dd></div>
                            <div><dt className="text-gray-400">สมัครเมื่อ</dt><dd className="font-medium">{fmtDate(u.created_at)}</dd></div>
                            <div><dt className="text-gray-400">ยืนยันอีเมลเมื่อ</dt><dd className="font-medium">{fmtDate(u.email_verified_at)}</dd></div>
                        </dl>

                        <div className="mt-6 border-t border-gray-100 pt-5">
                            <p className="mb-3 text-sm font-semibold">การจัดการ</p>
                            {self && <p className="mb-3 text-xs text-gray-400">นี่คือบัญชีของคุณ จึงเปลี่ยนบทบาทหรือระงับตัวเองไม่ได้</p>}
                            <div className="flex flex-wrap gap-2">
                                {u.role === "admin"
                                    ? <Action kind="role" value="customer" text="เปลี่ยนเป็นลูกค้า (ถอนสิทธิ์แอดมิน)" danger>ถอนสิทธิ์แอดมิน</Action>
                                    : <Action kind="role" value="admin" text="ตั้งเป็นแอดมิน (ต้องเปิด MFA ก่อนจึงเข้าหลังบ้านได้)">ตั้งเป็นแอดมิน</Action>}
                                {u.is_active
                                    ? <Action kind="status" value={false} text="ระงับบัญชี ผู้ใช้จะถูกออกจากระบบทุกอุปกรณ์ทันที" danger>ระงับบัญชี</Action>
                                    : <Action kind="status" value={true} text="เปิดใช้งานบัญชีอีกครั้ง">เปิดใช้งานบัญชี</Action>}
                                {(isLocked(u) || u.failed_login_count > 0) && (
                                    <Action kind="unlock" text="ปลดล็อกและล้างจำนวนครั้งที่กรอกผิด"><Lock size={14} className="mr-1.5 inline" />ปลดล็อก</Action>
                                )}
                            </div>

                            {pending && (
                                <div className="mt-4 rounded-2xl border border-orange-200 bg-orange-50 p-4" role="alert">
                                    <p className="text-sm font-medium text-orange-900">ยืนยันการดำเนินการ: {pending.text}</p>
                                    <div className="mt-3 flex gap-2">
                                        <button onClick={run} disabled={busy} className="rounded-xl bg-orange-500 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60">{busy ? "กำลังดำเนินการ..." : "ยืนยัน"}</button>
                                        <button onClick={() => setPending(null)} disabled={busy} className="rounded-xl px-4 py-2 text-sm text-gray-500 hover:bg-white">ยกเลิก</button>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="mt-6 border-t border-gray-100 pt-5">
                            <p className="mb-3 text-sm font-semibold">ประวัติล่าสุดของบัญชีนี้</p>
                            {detail.history.length === 0 && <p className="text-sm text-gray-400">ยังไม่มีประวัติ</p>}
                            <ul className="space-y-2.5">
                                {detail.history.map((h) => (
                                    <li key={h.id} className="rounded-xl bg-gray-50 px-3.5 py-2.5 text-sm">
                                        <p className="font-medium">{describeLog(h)}</p>
                                        <p className="text-xs text-gray-400">โดย {h.actor?.email || "ไม่ทราบ"} · {fmtDate(h.created_at)}</p>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </>
                )}
            </div>
        </div>,
        document.body
    );
}

/* ---------------- หน้ารายชื่อผู้ใช้ ---------------- */
export default function AdminUsers() {
    const { user: me } = useOutletContext();
    const [filters, setFilters] = useState({ q: "", role: "", status: "" });
    const [debouncedQ, setDebouncedQ] = useState("");
    const [page, setPage] = useState(1);
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [selected, setSelected] = useState(null);
    const closeModal = useCallback(() => setSelected(null), []);

    useEffect(() => {
        const t = setTimeout(() => { setDebouncedQ(filters.q); setPage(1); }, 400);
        return () => clearTimeout(t);
    }, [filters.q]);

    const load = useCallback(() => {
        setError("");
        adminUsersAPI({ q: debouncedQ || undefined, role: filters.role || undefined, status: filters.status || undefined, page, pageSize: 20 })
            .then(setData)
            .catch((e) => setError(apiError(e)));
    }, [debouncedQ, filters.role, filters.status, page]);
    useEffect(load, [load]);

    const setFilter = (k) => (e) => { setFilters((f) => ({ ...f, [k]: e.target.value })); if (k !== "q") setPage(1); };
    const selectCls = "h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100";

    return (
        <div>
            <h1 className="text-2xl font-bold">จัดการผู้ใช้</h1>
            <p className="mt-1 text-sm text-gray-400">ค้นหา ระงับบัญชี ปลดล็อก และจัดการบทบาท ทุกการกระทำถูกบันทึกประวัติ</p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                    <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                        value={filters.q} onChange={setFilter("q")} maxLength={50} aria-label="ค้นหาผู้ใช้"
                        placeholder="ค้นหาชื่อ อีเมล หรือเบอร์โทร"
                        className="h-11 w-full rounded-xl border border-gray-200 bg-white pl-11 pr-4 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                    />
                </div>
                <select value={filters.role} onChange={setFilter("role")} className={selectCls} aria-label="กรองตามบทบาท">
                    <option value="">ทุกบทบาท</option>
                    <option value="customer">ลูกค้า</option>
                    <option value="admin">แอดมิน</option>
                </select>
                <select value={filters.status} onChange={setFilter("status")} className={selectCls} aria-label="กรองตามสถานะ">
                    <option value="">ทุกสถานะ</option>
                    <option value="active">ใช้งานอยู่</option>
                    <option value="inactive">ถูกระงับ</option>
                    <option value="locked">ถูกล็อก</option>
                    <option value="unverified">ยังไม่ยืนยันอีเมล</option>
                </select>
            </div>

            {error && <p className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-600" role="alert">{error}</p>}

            <div className="mt-5 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
                {!data && !error && <Spinner />}
                {data && (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[640px] text-left text-sm">
                                <thead className="bg-gray-50 text-xs text-gray-500">
                                    <tr>
                                        <th className="px-4 py-3 font-medium">ผู้ใช้</th>
                                        <th className="px-4 py-3 font-medium">บทบาท</th>
                                        <th className="px-4 py-3 font-medium">สถานะ</th>
                                        <th className="hidden px-4 py-3 font-medium lg:table-cell">สมัครเมื่อ</th>
                                        <th className="px-4 py-3" />
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {data.users.map((u) => (
                                        <tr key={u.id} className="hover:bg-gray-50/60">
                                            <td className="px-4 py-3.5">
                                                <p className="font-medium">{u.full_name}{u.id === me.id && <span className="ml-2 text-xs text-orange-500">(คุณ)</span>}</p>
                                                <p className="text-xs text-gray-400">{u.email}</p>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <Badge tone={u.role === "admin" ? "orange" : "gray"}>
                                                    {u.role === "admin" && <ShieldCheck size={12} className="mr-1" />}{ROLE_LABEL[u.role] || u.role}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3.5"><UserBadges u={u} /></td>
                                            <td className="hidden px-4 py-3.5 text-gray-500 lg:table-cell">{fmtDate(u.created_at)}</td>
                                            <td className="px-4 py-3.5 text-right">
                                                <button onClick={() => setSelected(u.id)} className="rounded-lg border border-gray-200 px-3.5 py-2 text-xs font-semibold hover:border-orange-300 hover:text-orange-600">จัดการ</button>
                                            </td>
                                        </tr>
                                    ))}
                                    {data.users.length === 0 && (
                                        <tr><td colSpan={5} className="px-4 py-14 text-center text-gray-400">ไม่พบผู้ใช้ที่ตรงกับเงื่อนไข</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <Pager page={data.page} pageSize={data.pageSize} total={data.total} onChange={setPage} />
                    </>
                )}
            </div>

            {selected && <UserModal userId={selected} me={me} onClose={closeModal} onChanged={load} />}
        </div>
    );
}