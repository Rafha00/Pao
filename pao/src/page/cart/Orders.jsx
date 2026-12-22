import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Loader2, ReceiptText, ChevronLeft, ChevronRight, ArrowLeft, Truck, CreditCard, CheckCircle2 } from "lucide-react";
import { ordersAPI, orderAPI, payOrderAPI, cancelOrderAPI } from "../../api/shopApi";
import ShopShell from "../../components/ShopShell";
import NoticeModal from "../../components/NoticeModal";
import ConfirmFlow, { apiError } from "../../components/ConfirmFlow";

const baht = (n) => `฿${Number(n).toLocaleString("th-TH", { maximumFractionDigits: 2 })}`;
const fmt = (d) => (d ? new Date(d).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" }) : "—");

// สถานะตาม enum order_status จริงของระบบ
const STATUS = {
    pending_payment: ["รอชำระเงิน", "bg-amber-100 text-amber-700"],
    paid: ["ชำระเงินแล้ว", "bg-green-100 text-green-700"],
    awaiting_shipment: ["รอจัดส่ง", "bg-blue-100 text-blue-700"],
    shipped: ["จัดส่งแล้ว", "bg-indigo-100 text-indigo-700"],
    cancelled: ["ยกเลิก", "bg-red-100 text-red-600"],
};
const label = (s) => STATUS[s]?.[0] ?? String(s);
function StatusBadge({ status }) {
    return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${STATUS[status]?.[1] ?? "bg-gray-100 text-gray-600"}`}>{label(status)}</span>;
}

/* ---------------- รายการคำสั่งซื้อ ---------------- */
export default function Orders() {
    const [page, setPage] = useState(1);
    const [data, setData] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        setError("");
        ordersAPI({ page, pageSize: 10 }).then(setData).catch(() => setError("โหลดคำสั่งซื้อไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"));
    }, [page]);

    const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

    return (
        <ShopShell>
            <main className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-14">
                <h1 className="f-display text-3xl font-bold sm:text-4xl">คำสั่งซื้อของฉัน</h1>

                {error && <p className="mt-6 rounded-2xl bg-red-50 p-5 text-sm text-red-600" role="alert">{error}</p>}
                {!data && !error && <div className="flex justify-center py-24 text-[#1a2b22]/40"><Loader2 className="animate-spin" size={28} /></div>}

                {data && data.orders.length === 0 && (
                    <div className="py-24 text-center">
                        <ReceiptText size={44} className="mx-auto text-[#c9a56b]" />
                        <p className="mt-4 text-lg font-semibold">ยังไม่มีคำสั่งซื้อ</p>
                        <Link to="/products" className="mt-6 inline-flex h-12 items-center rounded-full bg-[#f26b1d] px-8 text-sm font-semibold text-white">เลือกซื้อสินค้า</Link>
                    </div>
                )}

                {data && data.orders.length > 0 && (
                    <>
                        <ul className="mt-8 space-y-3">
                            {data.orders.map((o) => (
                                <li key={o.id}>
                                    <Link to={`/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1a2b22]/10 bg-white p-5 transition hover:border-[#f26b1d] hover:shadow-md">
                                        <div>
                                            <p className="f-display font-bold">{o.order_no}</p>
                                            <p className="text-sm text-[#1a2b22]/55">{fmt(o.created_at)}</p>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <StatusBadge status={o.status} />
                                            <p className="min-w-[80px] text-right font-bold text-[#17372a]">{baht(o.total)}</p>
                                        </div>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        {pages > 1 && (
                            <div className="mt-8 flex items-center justify-center gap-3 text-sm">
                                <button onClick={() => setPage((n) => n - 1)} disabled={page <= 1} aria-label="หน้าก่อนหน้า" className="grid h-10 w-10 place-items-center rounded-full border border-[#1a2b22]/15 bg-white disabled:opacity-40"><ChevronLeft size={18} /></button>
                                <span className="min-w-[80px] text-center">{page} / {pages}</span>
                                <button onClick={() => setPage((n) => n + 1)} disabled={page >= pages} aria-label="หน้าถัดไป" className="grid h-10 w-10 place-items-center rounded-full border border-[#1a2b22]/15 bg-white disabled:opacity-40"><ChevronRight size={18} /></button>
                            </div>
                        )}
                    </>
                )}
            </main>
        </ShopShell>
    );
}

/* ---------------- รายละเอียดคำสั่งซื้อ + ชำระเงิน ---------------- */
export function OrderDetail() {
    const { id } = useParams();
    const [params] = useSearchParams();
    const justPaid = params.get("paid") === "1"; // กลับมาจากหน้าชำระเงิน (แค่แสดงผล สถานะจริงมาจากฐานข้อมูล)
    const backFromCancel = params.get("cancelled") === "1";

    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [paying, setPaying] = useState(false);
    const [notice, setNotice] = useState(null);
    const [flow, setFlow] = useState(null);

    const load = useCallback(
        () => orderAPI(id).then(setData).catch((e) => setError(e?.response?.status === 404 ? "ไม่พบคำสั่งซื้อนี้" : "โหลดคำสั่งซื้อไม่สำเร็จ กรุณาลองใหม่อีกครั้ง")),
        [id]
    );
    useEffect(() => { setData(null); setError(""); load(); }, [load]);

    const status = data?.order?.status;

    // webhook อาจมาช้ากว่าการ redirect เล็กน้อย จึงตรวจซ้ำทุก 3 วินาที (สูงสุด 10 ครั้ง)
    useEffect(() => {
        if (!justPaid || status !== "pending_payment") return;
        let n = 0;
        const t = setInterval(() => { n += 1; load(); if (n >= 10) clearInterval(t); }, 3000);
        return () => clearInterval(t);
    }, [justPaid, status, load]);

    const payNow = async () => {
        if (paying) return;
        setPaying(true);
        try {
            const { url } = await payOrderAPI(id);
            if (typeof url !== "string" || !url.startsWith("https://checkout.stripe.com/")) throw new Error("bad url");
            window.location.assign(url);
        } catch (e) {
            setNotice({ type: "error", title: "เปิดหน้าชำระเงินไม่สำเร็จ", message: e?.response ? apiError(e) : "กรุณาลองใหม่อีกครั้ง" });
            setPaying(false);
        }
    };

    const cancel = () =>
        setFlow({
            type: "danger", title: "ยกเลิกคำสั่งซื้อนี้?", text: "สินค้าจะถูกคืนเข้าสต็อก หากต้องการสินค้านี้ต้องสั่งซื้อใหม่",
            confirmLabel: "ยกเลิกคำสั่งซื้อ", doneTitle: "ยกเลิกคำสั่งซื้อเรียบร้อย", cancelText: "คำสั่งซื้อยังคงอยู่ตามเดิม",
            run: () => cancelOrderAPI(id), onDone: load,
        });

    const o = data?.order;
    const confirmed = ["paid", "awaiting_shipment", "shipped"].includes(status);

    return (
        <ShopShell>
            <main className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-14">
                <Link to="/orders" className="inline-flex items-center gap-2 text-sm font-semibold text-[#1a2b22]/60 hover:text-[#f26b1d]"><ArrowLeft size={16} /> คำสั่งซื้อทั้งหมด</Link>

                {error && <p className="mt-6 rounded-2xl bg-red-50 p-5 text-sm text-red-600" role="alert">{error}</p>}
                {!data && !error && <div className="flex justify-center py-24 text-[#1a2b22]/40"><Loader2 className="animate-spin" size={28} /></div>}

                {o && (
                    <div className="mt-6 space-y-6">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h1 className="f-display text-3xl font-bold">{o.order_no}</h1>
                                <p className="text-sm text-[#1a2b22]/55">สั่งซื้อเมื่อ {fmt(o.created_at)}</p>
                            </div>
                            <StatusBadge status={o.status} />
                        </div>

                        {status === "pending_payment" && (
                            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                                {justPaid ? (
                                    <p className="flex items-center gap-3 text-sm leading-7 text-amber-900"><Loader2 size={18} className="shrink-0 animate-spin" /> กำลังตรวจสอบการชำระเงิน กรุณารอสักครู่ ไม่ต้องปิดหน้านี้</p>
                                ) : (
                                    <>
                                        <p className="text-sm leading-7 text-amber-900">
                                            {backFromCancel ? "คุณยังไม่ได้ชำระเงิน คำสั่งซื้อยังรอชำระอยู่ " : "คำสั่งซื้อนี้รอการชำระเงิน "}
                                            กรุณาชำระภายใน 30 นาที มิฉะนั้นระบบจะยกเลิกอัตโนมัติและคืนสินค้าเข้าสต็อก
                                        </p>
                                        <div className="mt-4 flex flex-wrap gap-3">
                                            <button onClick={payNow} disabled={paying} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#f26b1d] px-7 text-sm font-semibold text-white transition hover:bg-[#e05a0e] disabled:opacity-60">
                                                {paying ? <Loader2 size={17} className="animate-spin" /> : <CreditCard size={17} />} {paying ? "กำลังเปิดหน้าชำระเงิน..." : `ชำระเงิน ${baht(o.total)}`}
                                            </button>
                                            <button onClick={cancel} className="h-11 rounded-full border border-amber-300 px-6 text-sm font-semibold text-amber-900 hover:bg-amber-100">ยกเลิกคำสั่งซื้อ</button>
                                        </div>
                                    </>
                                )}
                            </div>
                        )}
                        {confirmed && (
                            <p className="flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50 p-5 text-sm leading-7 text-green-800">
                                <CheckCircle2 size={20} className="shrink-0" /> {status === "shipped" ? "สินค้าถูกจัดส่งแล้ว" : "ชำระเงินเรียบร้อย ทีมงานกำลังเตรียมสินค้าของคุณ"}
                            </p>
                        )}
                        {o.tracking_no && (
                            <p className="flex items-center gap-3 rounded-2xl border border-[#1a2b22]/10 bg-white p-5 text-sm">
                                <Truck size={20} className="text-[#f26b1d]" />
                                <span>{o.carrier ? `${o.carrier} · ` : ""}เลขพัสดุ <span className="font-semibold">{o.tracking_no}</span></span>
                            </p>
                        )}
                        {status === "cancelled" && o.cancel_reason && (
                            <p className="rounded-2xl bg-red-50 p-5 text-sm text-red-700">เหตุผลการยกเลิก: {o.cancel_reason}</p>
                        )}

                        <section className="overflow-hidden rounded-2xl border border-[#1a2b22]/10 bg-white">
                            <ul className="divide-y divide-[#1a2b22]/10">
                                {data.items.map((it) => (
                                    <li key={it.id} className="flex items-center justify-between gap-4 p-4 text-sm">
                                        <div className="min-w-0">
                                            <p className="truncate font-semibold">{it.product_name}</p>
                                            <p className="text-[#1a2b22]/55">{baht(it.unit_price)} × {it.quantity}</p>
                                        </div>
                                        <p className="shrink-0 font-semibold">{baht(it.line_total)}</p>
                                    </li>
                                ))}
                            </ul>
                            <dl className="space-y-2 border-t border-[#1a2b22]/10 bg-[#f8f6f1] p-4 text-sm">
                                <div className="flex justify-between"><dt className="text-[#1a2b22]/60">ยอดสินค้า</dt><dd>{baht(o.subtotal)}</dd></div>
                                {Number(o.discount_amount) > 0 && <div className="flex justify-between"><dt className="text-[#1a2b22]/60">ส่วนลด</dt><dd>-{baht(o.discount_amount)}</dd></div>}
                                <div className="flex justify-between"><dt className="text-[#1a2b22]/60">ค่าจัดส่ง</dt><dd>{Number(o.shipping_fee) === 0 ? "ฟรี" : baht(o.shipping_fee)}</dd></div>
                                <div className="flex justify-between border-t border-[#1a2b22]/10 pt-2 text-base font-bold"><dt>รวมทั้งสิ้น</dt><dd className="text-[#f26b1d]">{baht(o.total)}</dd></div>
                            </dl>
                        </section>

                        <div className="grid gap-6 sm:grid-cols-2">
                            <section className="rounded-2xl border border-[#1a2b22]/10 bg-white p-5 text-sm">
                                <h2 className="f-display font-bold">ที่อยู่จัดส่ง</h2>
                                <p className="mt-2 font-semibold">{o.ship_recipient}</p>
                                <p className="text-[#1a2b22]/65">{o.ship_phone}</p>
                                <p className="mt-1 leading-6 text-[#1a2b22]/65">{o.ship_address} ต.{o.ship_subdistrict} อ.{o.ship_district} จ.{o.ship_province} {o.ship_postal_code}</p>
                            </section>
                            <section className="rounded-2xl border border-[#1a2b22]/10 bg-white p-5 text-sm">
                                <h2 className="f-display font-bold">ความคืบหน้า</h2>
                                <ol className="mt-3 space-y-3">
                                    {data.history.map((h) => (
                                        <li key={h.id} className="flex gap-3">
                                            <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#f26b1d]" />
                                            <span><span className="font-semibold">{label(h.to_status)}</span><span className="block text-xs text-[#1a2b22]/50">{fmt(h.created_at)}</span></span>
                                        </li>
                                    ))}
                                </ol>
                                {data.payment && <p className="mt-4 border-t border-[#1a2b22]/10 pt-3 text-[#1a2b22]/65">การชำระเงิน: {data.payment.paid_at ? `ชำระแล้ว ${fmt(data.payment.paid_at)}` : "ยังไม่ชำระ"}</p>}
                            </section>
                        </div>
                    </div>
                )}
            </main>

            {flow && <ConfirmFlow action={flow} onFinish={() => setFlow(null)} />}
            {notice && <NoticeModal type={notice.type} title={notice.title} message={notice.message} confirmLabel="ตกลง" onConfirm={() => setNotice(null)} />}
        </ShopShell>
    );
}