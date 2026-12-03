import { useEffect, useState } from "react";
import { adminAuditAPI } from "../../api/adminApi";
import { ACTION_LABELS, Badge, Pager, Spinner, apiError, describeLog, fmtDate } from "./ui";

export default function AdminAudit() {
    const [page, setPage] = useState(1);
    const [action, setAction] = useState("");
    const [data, setData] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        setError("");
        adminAuditAPI({ page, pageSize: 20, action: action || undefined })
            .then(setData)
            .catch((e) => setError(apiError(e)));
    }, [page, action]);

    return (
        <div>
            <h1 className="text-2xl font-bold">ประวัติการกระทำ</h1>
            <p className="mt-1 text-sm text-gray-400">บันทึกการทำงานของแอดมิน เพิ่มได้อย่างเดียว แก้หรือลบไม่ได้</p>

            <select
                value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} aria-label="กรองตามการกระทำ"
                className="mt-6 h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
            >
                <option value="">ทุกการกระทำ</option>
                {Object.entries(ACTION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>

            {error && <p className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-600" role="alert">{error}</p>}

            <div className="mt-5 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
                {!data && !error && <Spinner />}
                {data && (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[680px] text-left text-sm">
                                <thead className="bg-gray-50 text-xs text-gray-500">
                                    <tr>
                                        <th className="px-4 py-3 font-medium">เวลา</th>
                                        <th className="px-4 py-3 font-medium">ผู้ดำเนินการ</th>
                                        <th className="px-4 py-3 font-medium">การกระทำ</th>
                                        <th className="px-4 py-3 font-medium">บัญชีเป้าหมาย</th>
                                        <th className="hidden px-4 py-3 font-medium lg:table-cell">IP</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {data.logs.map((l) => (
                                        <tr key={l.id}>
                                            <td className="whitespace-nowrap px-4 py-3.5 text-gray-500">{fmtDate(l.created_at)}</td>
                                            <td className="px-4 py-3.5">{l.actor?.email || "—"}</td>
                                            <td className="px-4 py-3.5"><Badge tone="orange">{describeLog(l)}</Badge></td>
                                            <td className="px-4 py-3.5">{l.target?.email || "—"}</td>
                                            <td className="hidden px-4 py-3.5 text-xs text-gray-400 lg:table-cell">{l.ip || "—"}</td>
                                        </tr>
                                    ))}
                                    {data.logs.length === 0 && (
                                        <tr><td colSpan={5} className="px-4 py-14 text-center text-gray-400">ยังไม่มีประวัติ</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <Pager page={data.page} pageSize={data.pageSize} total={data.total} onChange={setPage} />
                    </>
                )}
            </div>
        </div>
    );
}