import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useOutletContext } from "react-router-dom";
import { Search, X, Truck } from "lucide-react";
import { adminOrdersAPI, adminOrderAPI, adminConfirmOrderAPI, adminShipOrderAPI, adminCancelOrderAPI } from "../../api/adminApi";
import ConfirmFlow from "../../components/ConfirmFlow";
import { Badge, Pager, Spinner, apiError, fmtDate, ORDER_STATUS } from "./Ui";

const baht = (n) => `฿${Number(n).toLocaleString("th-TH", { maximumFractionDigits: 2 })}`;
const TABS = [["", "ทั้งหมด"], ...Object.entries(ORDER_STATUS).map(([k, v]) => [k, v[0]])];
const CARRIERS = ["ไปรษณีย์ไทย", "Kerry Express", "Flash Express", "J&T Express", "DHL"];

function StatusBadge({ status }) {
    const [label, tone] = ORDER_STATUS[status] || [String(status), "gray"];
    return <Badge tone={tone}>{label}</Badge>;
}

const inputCls = "h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100";

/* ---------------- รายละเอียดและการดำเนินการกับออเดอร์ ---------------- */
function OrderModal({ id, perms, onClose, onChanged }) {
    const canUpdate = perms.includes("orders.update");
    const canCancel = perms.includes("orders.cancel");
    const [data, setData] = useState(null);
    const [loadError, setLoadError] = useState("");
    const [flow, setFlow] = useState(null);
    const [carrier, setCarrier] = useState("");
    const [tracking, setTracking] = useState("");
    const [reason, setReason] = useState("");
    const [formError, setFormError] = useState("");

    const load = useCallback(() => {
        adminOrderAPI(id).then(setData).catch((e) => setLoadError(apiError(e)));
    }, [id]);
    useEffect(() => { load(); }, [load]);
    const refresh = () => { load(); onChanged(); };

    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => { document.body.style.overflow = prev; };
    }, []);
    // NoticeModal ดัก Esc ของตัวเองไว้ จึงปิดหน้าต่างนี้ด้วย Esc ได้เมื่อไม่มี popup ซ้อนอยู่
    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && !flow && onClose();
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [flow, onClose]);

    const o = data?.order;
    const status = o?.status;

    const askConfirm = () =>
        setFlow({
            type: "warning", title: "ยืนยันคำสั่งซื้อนี้?", text: `ออเดอร์ ${o.order_no} ชำระเงินแล้ว จะเปลี่ยนสถานะเป็น "รอจัดส่ง"`,
            confirmLabel: "ยืนยันคำสั่งซื้อ", doneTitle: "ยืนยันคำสั่งซื้อเรียบร้อย", cancelText: "สถานะออเดอร์ไม่เปลี่ยนแปลง",
            run: () => adminConfirmOrderAPI(id), onDone: refresh,
        });

    const askShip = () => {
        setFormError("");
        if (!carrier.trim()) return setFormError("กรุณากรอกชื่อขนส่ง");
        if (!/^[A-Za-z0-9-]{3,40}$/.test(tracking.trim())) return setFormError("เลขพัสดุใช้ได้เฉพาะตัวอักษรอังกฤษ ตัวเลข และขีด (3–40 ตัว)");
        setFlow({
            type: "warning", title: "บันทึกการจัดส่ง?", text: `${carrier.trim()} · ${tracking.trim()} ลูกค้าจะเห็นเลขพัสดุนี้ในหน้าคำสั่งซื้อ`,
            confirmLabel: "บันทึกการจัดส่ง", doneTitle: "บันทึกการจัดส่งเรียบร้อย", cancelText: "ยังไม่ได้บันทึกการจัดส่ง",
            run: () => adminShipOrderAPI(id, { carrier: carrier.trim(), tracking_no: tracking.trim() }), onDone: refresh,
        });
    };

    const askCancel = () => {
        setFormError("");
        if (reason.trim().length < 3) return setFormError("กรุณากรอกเหตุผลการยกเลิก (อย่างน้อย 3 ตัวอักษร)");
        const paid = status !== "pending_payment";
        setFlow({
            type: "danger", title: "ยกเลิกคำสั่งซื้อนี้?",
            text: paid
                ? `ออเดอร์ ${o.order_no} ชำระเงินแล้ว ระบบจะคืนเงินเต็มจำนวนให้ลูกค้าผ่าน Stripe และคืนสินค้าเข้าสต็อก การกระทำนี้ย้อนกลับไม่ได้`
                : `ออเดอร์ ${o.order_no} ยังไม่ชำระเงิน ระบบจะปิดหน้าชำระเงินและคืนสินค้าเข้าสต็อก`,
            confirmLabel: "ยกเลิกคำสั่งซื้อ", doneTitle: "ยกเลิกคำสั่งซื้อเรียบร้อย", cancelText: "คำสั่งซื้อยังคงอยู่ตามเดิม",
            doneText: (r) => (r?.refunded ? "คืนเงินให้ลูกค้าและยกเลิกเรียบร้อย" : "คืนสินค้าเข้าสต็อกเรียบร้อย"),
            run: () => adminCancelOrderAPI(id, reason.trim()), onDone: refresh,
        });
    };

    return createPortal(
        <>
            <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && !flow && onClose()}>
                <div role="dialog" aria-modal="true" aria-label="รายละเอียดออเดอร์" className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <h2 className="text-xl font-bold">{o?.order_no || "..."}</h2>
                            {o && <p className="text-sm text-gray-400">สั่งซื้อเมื่อ {fmtDate(o.created_at)}</p>}
                        </div>
                        <div className="flex items-center gap-3">
                            {status && <StatusBadge status={status} />}
                            <button onClick={onClose} aria-label="ปิด" className="grid h-9 w-9 place-items-center rounded-lg text-gray-400 hover:bg-gray-100"><X size={18} /></button>
                        </div>
                    </div>

                    {!o && !loadError && <Spinner />}
                    {loadError && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600" role="alert">{loadError}</p>}

                    {o && (
                        <div className="mt-5 space-y-5">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <section className="rounded-2xl bg-gray-50 p-4 text-sm">
                                    <h3 className="font-semibold">ลูกค้า</h3>
                                    <p className="mt-1">{data.customer?.full_name || "—"}</p>
                                    <p className="text-gray-500">{data.customer?.email}</p>
                                    <p className="text-gray-500">{data.customer?.phone || "—"}</p>
                                </section>
                                <section className="rounded-2xl bg-gray-50 p-4 text-sm">
                                    <h3 className="font-semibold">ที่อยู่จัดส่ง</h3>
                                    <p className="mt-1">{o.ship_recipient} · {o.ship_phone}</p>
                                    <p className="leading-6 text-gray-500">{o.ship_address} ต.{o.ship_subdistrict} อ.{o.ship_district} จ.{o.ship_province} {o.ship_postal_code}</p>
                                </section>
                            </div>

                            {o.tracking_no && (
                                <p className="flex items-center gap-2 rounded-2xl border border-gray-100 p-4 text-sm"><Truck size={18} className="text-orange-500" /> {o.carrier} · <b>{o.tracking_no}</b> ({fmtDate(o.shipped_at)})</p>
                            )}
                            {status === "cancelled" && o.cancel_reason && (
                                <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">เหตุผลการยกเลิก: {o.cancel_reason}</p>
                            )}

                            <section className="overflow-hidden rounded-2xl border border-gray-100">
                                <ul className="divide-y divide-gray-100">
                                    {data.items.map((it) => (
                                        <li key={it.id} className="flex justify-between gap-4 p-3.5 text-sm">
                                            <span className="min-w-0 truncate">{it.product_name} <span className="text-gray-400">× {it.quantity}</span></span>
                                            <span className="shrink-0 font-medium">{baht(it.line_total)}</span>
                                        </li>
                                    ))}
                                </ul>
                                <dl className="space-y-1.5 bg-gray-50 p-3.5 text-sm">
                                    <div className="flex justify-between"><dt className="text-gray-500">ยอดสินค้า</dt><dd>{baht(o.subtotal)}</dd></div>
                                    <div className="flex justify-between"><dt className="text-gray-500">ค่าจัดส่ง</dt><dd>{Number(o.shipping_fee) === 0 ? "ฟรี" : baht(o.shipping_fee)}</dd></div>
                                    <div className="flex justify-between border-t border-gray-200 pt-1.5 font-bold"><dt>รวมทั้งสิ้น</dt><dd>{baht(o.total)}</dd></div>
                                </dl>
                            </section>

                            {data.payment && (
                                <p className="text-sm text-gray-500">
                                    การชำระเงิน: {data.payment.status === "succeeded" ? `ชำระแล้ว ${fmtDate(data.payment.paid_at)}` : data.payment.status === "refunded" ? `คืนเงินแล้ว ${fmtDate(data.payment.refunded_at)}` : data.payment.status === "failed" ? "ไม่สำเร็จ/หมดเวลา" : "รอชำระ"}
                                </p>
                            )}

                            {/* การดำเนินการ ตามสถานะและสิทธิ์ของบทบาท */}
                            {canUpdate && status === "paid" && (
                                <button onClick={askConfirm} className="h-11 rounded-xl bg-orange-500 px-6 text-sm font-semibold text-white hover:bg-orange-600">ยืนยันคำสั่งซื้อ (รอจัดส่ง)</button>
                            )}

                            {canUpdate && status === "awaiting_shipment" && (
                                <section className="rounded-2xl border border-gray-200 p-4">
                                    <h3 className="text-sm font-semibold">บันทึกการจัดส่ง</h3>
                                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                        <input list="carriers" value={carrier} onChange={(e) => setCarrier(e.target.value)} maxLength={50} placeholder="ขนส่ง" aria-label="ขนส่ง" className={inputCls} />
                                        <datalist id="carriers">{CARRIERS.map((c) => <option key={c} value={c} />)}</datalist>
                                        <input value={tracking} onChange={(e) => setTracking(e.target.value)} maxLength={40} placeholder="เลขพัสดุ" aria-label="เลขพัสดุ" className={inputCls} />
                                    </div>
                                    <button onClick={askShip} className="mt-3 h-11 rounded-xl bg-orange-500 px-6 text-sm font-semibold text-white hover:bg-orange-600">บันทึกการจัดส่ง</button>
                                </section>
                            )}

                            {canCancel && ["pending_payment", "paid", "awaiting_shipment"].includes(status) && (
                                <section className="rounded-2xl border border-red-100 p-4">
                                    <h3 className="text-sm font-semibold text-red-600">ยกเลิกคำสั่งซื้อ</h3>
                                    <textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} rows={2} placeholder="เหตุผลการยกเลิก (ลูกค้าจะเห็นข้อความนี้)" aria-label="เหตุผลการยกเลิก"
                                        className="mt-3 w-full rounded-xl border border-gray-200 p-3 text-sm outline-none focus:border-red-300 focus:ring-4 focus:ring-red-50" />
                                    <button onClick={askCancel} className="mt-3 h-11 rounded-xl border border-red-200 px-6 text-sm font-semibold text-red-600 hover:bg-red-50">ยกเลิกคำสั่งซื้อ{status !== "pending_payment" ? " และคืนเงิน" : ""}</button>
                                </section>
                            )}
                            {formError && <p className="text-sm text-red-600" role="alert">{formError}</p>}

                            <section>
                                <h3 className="mb-2 text-sm font-semibold">ประวัติสถานะ</h3>
                                <ol className="space-y-2">
                                    {data.history.map((h) => (
                                        <li key={h.id} className="rounded-xl bg-gray-50 px-3.5 py-2.5 text-sm">
                                            <p className="font-medium"><StatusBadge status={h.to_status} /> {h.note && <span className="ml-1 text-gray-600">{h.note}</span>}</p>
                                            <p className="mt-1 text-xs text-gray-400">โดย {h.actor} · {fmtDate(h.created_at)}</p>
                                        </li>
                                    ))}
                                </ol>
                            </section>
                        </div>
                    )}
                </div>
            </div>
            {flow && <ConfirmFlow action={flow} onFinish={() => setFlow(null)} />}
        </>,
        document.body
    );
}

/* ---------------- หน้ารายการออเดอร์ ---------------- */
export default function AdminOrders() {
    const { permissions } = useOutletContext();
    const [status, setStatus] = useState("");
    const [q, setQ] = useState("");
    const [debouncedQ, setDebouncedQ] = useState("");
    const [page, setPage] = useState(1);
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [selected, setSelected] = useState(null);
    const closeModal = useCallback(() => setSelected(null), []);

    useEffect(() => {
        const t = setTimeout(() => { setDebouncedQ(q); setPage(1); }, 400);
        return () => clearTimeout(t);
    }, [q]);

    const load = useCallback(() => {
        setError("");
        adminOrdersAPI({ status: status || undefined, q: debouncedQ || undefined, page, pageSize: 20 })
            .then(setData).catch((e) => setError(apiError(e)));
    }, [status, debouncedQ, page]);
    useEffect(() => { load(); }, [load]);

    const totalAll = data ? Object.values(data.counts).reduce((a, b) => a + b, 0) : 0;

    return (
        <div>
            <h1 className="text-2xl font-bold">ออเดอร์</h1>
            <p className="mt-1 text-sm text-gray-400">ตรวจสอบ ยืนยัน จัดส่ง และยกเลิกคำสั่งซื้อ ทุกการกระทำถูกบันทึกประวัติ</p>

            <div className="mt-6 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="สถานะออเดอร์">
                {TABS.map(([key, label]) => (
                    <button
                        key={key || "all"} role="tab" aria-selected={status === key} onClick={() => { setStatus(key); setPage(1); }}
                        className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${status === key ? "bg-orange-500 text-white" : "bg-white text-gray-500 border border-gray-200 hover:border-orange-300"}`}
                    >
                        {label}{data ? ` (${key ? data.counts[key] ?? 0 : totalAll})` : ""}
                    </button>
                ))}
            </div>

            <div className="relative mt-4 max-w-md">
                <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={50} aria-label="ค้นหาออเดอร์" placeholder="ค้นหาเลขออเดอร์ ชื่อผู้รับ หรือเบอร์โทร"
                    className="h-11 w-full rounded-xl border border-gray-200 bg-white pl-11 pr-4 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" />
            </div>

            {error && <p className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-600" role="alert">{error}</p>}

            <div className="mt-5 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
                {!data && !error && <Spinner />}
                {data && (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[680px] text-left text-sm">
                                <thead className="bg-gray-50 text-xs text-gray-500">
                                    <tr>
                                        <th className="px-4 py-3 font-medium">เลขที่ออเดอร์</th>
                                        <th className="px-4 py-3 font-medium">ผู้รับ</th>
                                        <th className="px-4 py-3 font-medium">ยอดรวม</th>
                                        <th className="px-4 py-3 font-medium">สถานะ</th>
                                        <th className="hidden px-4 py-3 font-medium lg:table-cell">สั่งซื้อเมื่อ</th>
                                        <th className="px-4 py-3" />
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {data.orders.map((o) => (
                                        <tr key={o.id} className="hover:bg-gray-50/60">
                                            <td className="px-4 py-3.5 font-semibold">{o.order_no}</td>
                                            <td className="px-4 py-3.5"><p>{o.ship_recipient}</p><p className="text-xs text-gray-400">{o.ship_province}</p></td>
                                            <td className="px-4 py-3.5 font-medium">{baht(o.total)}</td>
                                            <td className="px-4 py-3.5"><StatusBadge status={o.status} /></td>
                                            <td className="hidden px-4 py-3.5 text-gray-500 lg:table-cell">{fmtDate(o.created_at)}</td>
                                            <td className="px-4 py-3.5 text-right">
                                                <button onClick={() => setSelected(o.id)} className="rounded-lg border border-gray-200 px-3.5 py-2 text-xs font-semibold hover:border-orange-300 hover:text-orange-600">จัดการ</button>
                                            </td>
                                        </tr>
                                    ))}
                                    {data.orders.length === 0 && <tr><td colSpan={6} className="px-4 py-14 text-center text-gray-400">ไม่พบออเดอร์ที่ตรงกับเงื่อนไข</td></tr>}
                                </tbody>
                            </table>
                        </div>
                        <Pager page={data.page} pageSize={data.pageSize} total={data.total} onChange={setPage} />
                    </>
                )}
            </div>

            {selected && <OrderModal id={selected} perms={permissions} onClose={closeModal} onChanged={load} />}
        </div>
    );
}