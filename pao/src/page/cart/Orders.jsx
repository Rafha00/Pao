import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
    Loader2,
    ReceiptText,
    ChevronLeft,
    ChevronRight,
    ArrowLeft,
    Truck,
    CreditCard,
    CheckCircle2,
    XCircle,
    RefreshCw,
    ShieldCheck,
    MapPin,
} from "lucide-react";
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


function PaymentPopup({ type, orderNo, message, onClose }) {
    if (!type) return null;

    const configs = {
        processing: {
            icon: Loader2,
            title: "กำลังดำเนินการชำระเงิน",
            description: "ระบบกำลังเชื่อมต่อและตรวจสอบสถานะการชำระเงิน กรุณารอสักครู่",
            color: "text-[#ef7928]",
            bg: "bg-[#fff0dc]",
            button: "กำลังตรวจสอบ...",
            spin: true
        },
        failed: {
            icon: XCircle,
            title: "ชำระเงินไม่สำเร็จ",
            description: message || "ไม่สามารถดำเนินการชำระเงินได้ กรุณาตรวจสอบและลองใหม่อีกครั้ง",
            color: "text-red-500",
            bg: "bg-red-50",
            button: "ตกลง"
        },
        success: {
            icon: CheckCircle2,
            title: "ชำระเงินสำเร็จ!",
            description: "ขอบคุณสำหรับการสั่งซื้อ ระบบได้รับการชำระเงินของคุณเรียบร้อยแล้ว",
            color: "text-green-600",
            bg: "bg-green-50",
            button: "ดูรายละเอียดคำสั่งซื้อ"
        }
    };

    const config = configs[type];
    const Icon = config.icon;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#302014]/55 px-5 py-6 backdrop-blur-sm">

            <div className="relative w-full max-w-md overflow-hidden rounded-[30px] border border-[#f2e4d1] bg-[#fffdf8] shadow-[0_25px_100px_rgba(54,35,18,0.25)] animate-in zoom-in-95 duration-300">

                {/* TOP DECORATION */}
                <div className="absolute -right-16 -top-20 h-48 w-48 rounded-full bg-[#ffecd5] opacity-70" />
                <div className="absolute -left-20 -top-20 h-40 w-40 rounded-full bg-[#fff1df] opacity-80" />

                <div className="relative px-7 pb-8 pt-10 text-center sm:px-9">

                    {/* ICON */}
                    <div className={`mx-auto flex h-24 w-24 items-center justify-center rounded-[30px] ${config.bg}`}>
                        <Icon
                            size={48}
                            strokeWidth={1.8}
                            className={`${config.color} ${config.spin ? "animate-spin" : ""}`}
                        />
                    </div>

                    {/* TITLE */}
                    <h2 className="mt-7 text-2xl font-extrabold tracking-tight text-[#513a29]">
                        {config.title}
                    </h2>

                    <p className="mx-auto mt-3 max-w-xs text-sm leading-7 text-[#9d8874]">
                        {config.description}
                    </p>

                    {/* ORDER NUMBER */}
                    {orderNo && (
                        <div className="mt-6 rounded-2xl border border-[#f0e3d2] bg-[#fff8ee] px-4 py-3">
                            <p className="text-[11px] font-medium text-[#b19a81]">
                                หมายเลขคำสั่งซื้อ
                            </p>
                            <p className="mt-1 font-bold tracking-wide text-[#765239]">
                                {orderNo}
                            </p>
                        </div>
                    )}

                    {/* PROCESSING ANIMATION */}
                    {type === "processing" && (
                        <div className="mx-auto mt-7 flex max-w-[190px] gap-1.5">
                            {[0, 1, 2, 3].map((i) => (
                                <div
                                    key={i}
                                    className="h-1.5 flex-1 animate-pulse rounded-full bg-[#f3a35e]"
                                    style={{
                                        animationDelay: `${i * 180}ms`
                                    }}
                                />
                            ))}
                        </div>
                    )}

                    {/* BUTTON */}
                    {type !== "processing" && (
                        <button
                            onClick={onClose}
                            className={`mt-7 flex h-13 w-full items-center justify-center gap-2 rounded-2xl px-5 py-4 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5 ${
                                type === "success"
                                    ? "bg-[#249b58] shadow-green-100 hover:bg-[#168447]"
                                    : "bg-[#ef7928] shadow-orange-100 hover:bg-[#dc681c]"
                            }`}
                        >
                            {type === "success" ? (
                                <ShieldCheck size={19} />
                            ) : (
                                <RefreshCw size={17} />
                            )}

                            {config.button}
                        </button>
                    )}

                    {type === "processing" && (
                        <p className="mt-6 text-[11px] text-[#b19a81]">
                            กรุณาอย่าปิดหน้าต่างนี้ขณะระบบกำลังตรวจสอบ
                        </p>
                    )}

                    <p className="mt-5 text-[10px] tracking-widest text-[#c2ac93]">
                        THANK YOU FOR YOUR ORDER
                    </p>
                </div>
            </div>
        </div>
    );
}


/* ---------------- รายละเอียดคำสั่งซื้อ + ชำระเงิน ---------------- */

export function OrderDetail() {
    const { id } = useParams();
    const [params] = useSearchParams();

    const justPaid = params.get("paid") === "1";
    const backFromCancel = params.get("cancelled") === "1";

    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [paying, setPaying] = useState(false);
    const [notice, setNotice] = useState(null);
    const [flow, setFlow] = useState(null);
    const [paymentPopup, setPaymentPopup] = useState(null);

    const load = useCallback(
        () => orderAPI(id)
            .then((r) => {
                setData(r);
                setError("");
                return r;
            })
            .catch((e) => {
                setError(
                    e?.response?.status === 404
                        ? "ไม่พบคำสั่งซื้อนี้"
                        : "โหลดคำสั่งซื้อไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
                );
                throw e;
            }),
        [id]
    );

    useEffect(() => {
        setData(null);
        setError("");
        load().catch(() => {});
    }, [load]);

    const o = data?.order;
    const status = o?.status;

    const confirmed = [
        "paid",
        "awaiting_shipment",
        "shipped"
    ].includes(status);

    // กลับมาจาก Stripe โดยผู้ใช้ยกเลิกการชำระเงิน
    useEffect(() => {
        if (backFromCancel) {
            setPaymentPopup({
                type: "failed",
                message: "คุณยกเลิกการชำระเงิน คำสั่งซื้อยังไม่ได้รับการชำระเงิน คุณสามารถลองใหม่ได้อีกครั้ง"
            });
        }
    }, [backFromCancel]);

    // กลับมาจาก Stripe และกำลังรอ Webhook
    useEffect(() => {
        if (!justPaid) return;

        if (status === "pending_payment") {
            setPaymentPopup({
                type: "processing"
            });
        }

        if (confirmed) {
            setPaymentPopup({
                type: "success"
            });
        }
    }, [justPaid, status, confirmed]);

    // ตรวจสอบสถานะจริงจากฐานข้อมูลทุก 3 วินาที
    // จนกว่า Webhook จะอัปเดตสถานะ
    useEffect(() => {
        if (!justPaid || status !== "pending_payment") return;

        const timer = setInterval(() => {
            load().catch(() => {});
        }, 3000);

        return () => clearInterval(timer);
    }, [justPaid, status, load]);

    // เริ่มต้นการชำระเงิน
    const payNow = async () => {
        if (paying) return;

        setPaying(true);

        setPaymentPopup({
            type: "processing"
        });

        try {
            const { url } = await payOrderAPI(id);

            if (
                typeof url !== "string" ||
                !url.startsWith("https://checkout.stripe.com/")
            ) {
                throw new Error("ไม่พบลิงก์ชำระเงินที่ถูกต้อง");
            }

            window.location.assign(url);

        } catch (e) {
            setPaymentPopup({
                type: "failed",
                message: e?.response
                    ? apiError(e)
                    : "ไม่สามารถเปิดหน้าชำระเงินได้ กรุณาลองใหม่อีกครั้ง"
            });

            setPaying(false);
        }
    };

    // ยกเลิกคำสั่งซื้อ
    const cancel = () =>
        setFlow({
            type: "danger",
            title: "ยกเลิกคำสั่งซื้อนี้?",
            text: "สินค้าจะถูกคืนเข้าสต็อก หากต้องการสินค้านี้ต้องสั่งซื้อใหม่",
            confirmLabel: "ยกเลิกคำสั่งซื้อ",
            doneTitle: "ยกเลิกคำสั่งซื้อเรียบร้อย",
            cancelText: "คำสั่งซื้อยังคงอยู่ตามเดิม",
            run: () => cancelOrderAPI(id),
            onDone: load
        });

    return (
        <ShopShell>
            <main className="min-h-screen bg-[#fffaf1] px-5 py-10 sm:px-8 sm:py-14">

                <div className="mx-auto max-w-5xl">

                    {/* BACK */}
                    <Link
                        to="/orders"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-[#9c8067] transition hover:text-[#ef7928]"
                    >
                        <ArrowLeft size={17} />
                        คำสั่งซื้อทั้งหมด
                    </Link>

                    {/* ERROR */}
                    {error && (
                        <div className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-600">
                            {error}
                            <button
                                onClick={() => load().catch(() => {})}
                                className="ml-2 font-bold underline"
                            >
                                ลองอีกครั้ง
                            </button>
                        </div>
                    )}

                    {/* LOADING */}
                    {!data && !error && (
                        <div className="flex flex-col items-center justify-center py-28">
                            <Loader2
                                size={36}
                                className="animate-spin text-[#ef7928]"
                            />
                            <p className="mt-4 text-sm text-[#a18b77]">
                                กำลังโหลดข้อมูลคำสั่งซื้อ...
                            </p>
                        </div>
                    )}

                    {o && (
                        <div className="mt-7 space-y-7">

                            {/* HEADER */}
                            <section className="relative overflow-hidden rounded-[30px] bg-[#fff0d9] p-6 sm:p-9">
                                <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full border-[35px] border-white/30" />

                                <div className="relative">
                                    <div className="flex flex-wrap items-center justify-between gap-4">
                                        <div>
                                            <span className="inline-flex items-center gap-2 rounded-full bg-white/70 px-4 py-2 text-xs font-bold text-[#e77b2e]">
                                                <ReceiptText size={15} />
                                                ORDER DETAILS
                                            </span>

                                            <h1 className="mt-4 break-all text-2xl font-extrabold text-[#543a29] sm:text-3xl">
                                                {o.order_no}
                                            </h1>

                                            <p className="mt-2 text-sm text-[#a18b77]">
                                                สั่งซื้อเมื่อ{" "}
                                                {fmt(o.created_at)}
                                            </p>
                                        </div>

                                        <StatusBadge status={status} />
                                    </div>

                                    <div className="mt-7 flex items-center justify-between gap-3 rounded-2xl border border-white/70 bg-white/60 p-4">
                                        <div>
                                            <p className="text-xs text-[#a18b77]">
                                                ยอดชำระทั้งหมด
                                            </p>
                                            <p className="mt-1 text-2xl font-extrabold text-[#ed7928]">
                                                {baht(o.total)}
                                            </p>
                                        </div>

                                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#ed7928]">
                                            <CreditCard size={24} />
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* PENDING PAYMENT */}
                            {status === "pending_payment" && (
                                <section className="rounded-[26px] border border-[#f2dfc5] bg-white p-6 shadow-sm sm:p-7">

                                    <div className="flex items-center gap-3">
                                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fff0dc] text-[#ed7928]">
                                            <CreditCard size={23} />
                                        </div>

                                        <div>
                                            <h2 className="font-bold text-[#543a29]">
                                                รอการชำระเงิน
                                            </h2>
                                            <p className="mt-1 text-xs text-[#a18b77]">
                                                กรุณาดำเนินการชำระเงินเพื่อยืนยันคำสั่งซื้อ
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-5 rounded-2xl bg-[#fff8ee] p-4">
                                        <p className="text-sm leading-7 text-[#967b60]">
                                            {backFromCancel
                                                ? "คุณยังไม่ได้ชำระเงิน คำสั่งซื้อยังคงรอชำระเงินอยู่"
                                                : "คำสั่งซื้อของคุณกำลังรอการชำระเงิน กรุณาชำระภายในเวลาที่ระบบกำหนด มิฉะนั้นคำสั่งซื้ออาจถูกยกเลิกอัตโนมัติ"}
                                        </p>
                                    </div>

                                    <div className="mt-5 flex flex-wrap gap-3">
                                        <button
                                            onClick={payNow}
                                            disabled={paying}
                                            className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#ef7928] px-7 text-sm font-bold text-white shadow-lg shadow-orange-100 transition hover:-translate-y-0.5 hover:bg-[#df681b] disabled:opacity-50"
                                        >
                                            {paying ? (
                                                <Loader2 size={18} className="animate-spin" />
                                            ) : (
                                                <CreditCard size={18} />
                                            )}

                                            {paying
                                                ? "กำลังดำเนินการ..."
                                                : `ชำระเงิน ${baht(o.total)}`}
                                        </button>

                                        <button
                                            onClick={cancel}
                                            className="h-12 rounded-2xl border border-[#ead8c3] bg-white px-6 text-sm font-semibold text-[#987b65] transition hover:bg-[#fff6e9]"
                                        >
                                            ยกเลิกคำสั่งซื้อ
                                        </button>
                                    </div>
                                </section>
                            )}

                            {/* PAYMENT SUCCESS */}
                            {confirmed && (
                                <section className="flex items-center gap-4 rounded-[26px] border border-green-100 bg-white p-6 shadow-sm">
                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-green-50 text-green-600">
                                        <CheckCircle2 size={26} />
                                    </div>

                                    <div>
                                        <h2 className="font-bold text-[#315d40]">
                                            ชำระเงินเรียบร้อยแล้ว
                                        </h2>
                                        <p className="mt-1 text-sm leading-6 text-[#8b9e8f]">
                                            ทีมงานกำลังเตรียมสินค้าของคุณ
                                            เพื่อจัดส่งถึงหน้าบ้าน
                                        </p>
                                    </div>
                                </section>
                            )}

                            {/* TRACKING */}
                            {o.tracking_no && (
                                <section className="flex items-center gap-4 rounded-[24px] border border-[#f0e1ce] bg-white p-5">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fff0dc] text-[#ed7928]">
                                        <Truck size={23} />
                                    </div>

                                    <div>
                                        <p className="text-sm font-bold text-[#543a29]">
                                            ข้อมูลการจัดส่ง
                                        </p>
                                        <p className="mt-1 text-xs text-[#a18b77]">
                                            {o.carrier ? `${o.carrier} · ` : ""}
                                            เลขพัสดุ {o.tracking_no}
                                        </p>
                                    </div>
                                </section>
                            )}

                            {/* CANCELLED */}
                            {status === "cancelled" && (
                                <section className="rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-600">
                                    คำสั่งซื้อนี้ถูกยกเลิก
                                    {o.cancel_reason && (
                                        <p className="mt-2">
                                            เหตุผล: {o.cancel_reason}
                                        </p>
                                    )}
                                </section>
                            )}

                            {/* PRODUCTS */}
                            <section className="overflow-hidden rounded-[26px] border border-[#f0e1ce] bg-white shadow-sm">

                                <div className="border-b border-[#f0e7dc] px-6 py-5">
                                    <h2 className="font-bold text-[#543a29]">
                                        รายการสินค้า
                                    </h2>
                                    <p className="mt-1 text-xs text-[#a18b77]">
                                        รายละเอียดสินค้าที่สั่งซื้อ
                                    </p>
                                </div>

                                <ul className="divide-y divide-[#f1e8dd]">
                                    {data.items.map((it) => (
                                        <li
                                            key={it.id}
                                            className="flex items-center justify-between gap-4 p-5"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-bold text-[#543a29]">
                                                    {it.product_name}
                                                </p>
                                                <p className="mt-1 text-xs text-[#a18b77]">
                                                    {baht(it.unit_price)} × {it.quantity}
                                                </p>
                                            </div>

                                            <p className="shrink-0 font-bold text-[#765239]">
                                                {baht(it.line_total)}
                                            </p>
                                        </li>
                                    ))}
                                </ul>

                                <dl className="space-y-3 bg-[#fff9f1] p-6 text-sm">
                                    <div className="flex justify-between">
                                        <dt className="text-[#a18b77]">ยอดสินค้า</dt>
                                        <dd className="font-semibold text-[#65452e]">
                                            {baht(o.subtotal)}
                                        </dd>
                                    </div>

                                    {Number(o.discount_amount) > 0 && (
                                        <div className="flex justify-between">
                                            <dt className="text-[#a18b77]">ส่วนลด</dt>
                                            <dd className="font-semibold text-green-600">
                                                -{baht(o.discount_amount)}
                                            </dd>
                                        </div>
                                    )}

                                    <div className="flex justify-between">
                                        <dt className="text-[#a18b77]">ค่าจัดส่ง</dt>
                                        <dd className="font-semibold text-[#65452e]">
                                            {Number(o.shipping_fee) === 0
                                                ? "ฟรี"
                                                : baht(o.shipping_fee)}
                                        </dd>
                                    </div>

                                    <div className="flex justify-between border-t border-[#eadfce] pt-4 text-base font-extrabold">
                                        <dt className="text-[#543a29]">รวมทั้งสิ้น</dt>
                                        <dd className="text-[#ed7928]">
                                            {baht(o.total)}
                                        </dd>
                                    </div>
                                </dl>
                            </section>

                            {/* ADDRESS + HISTORY */}
                            <div className="grid gap-6 sm:grid-cols-2">

                                <section className="rounded-[25px] border border-[#f0e1ce] bg-white p-6">
                                    <div className="flex items-center gap-3">
                                        <MapPin size={20} className="text-[#ed7928]" />
                                        <h2 className="font-bold text-[#543a29]">
                                            ที่อยู่จัดส่ง
                                        </h2>
                                    </div>

                                    <p className="mt-5 font-bold text-[#65452e]">
                                        {o.ship_recipient}
                                    </p>

                                    <p className="mt-1 text-sm text-[#a18b77]">
                                        {o.ship_phone}
                                    </p>

                                    <p className="mt-2 text-sm leading-7 text-[#8c7968]">
                                        {o.ship_address} ต.{o.ship_subdistrict} อ.{o.ship_district} จ.{o.ship_province} {o.ship_postal_code}
                                    </p>
                                </section>

                                <section className="rounded-[25px] border border-[#f0e1ce] bg-white p-6">
                                    <div className="flex items-center gap-3">
                                        <ReceiptText size={20} className="text-[#ed7928]" />
                                        <h2 className="font-bold text-[#543a29]">
                                            ความคืบหน้าคำสั่งซื้อ
                                        </h2>
                                    </div>

                                    <ol className="mt-5 space-y-5">
                                        {data.history.map((h) => (
                                            <li key={h.id} className="flex gap-3">
                                                <span className="mt-1.5 h-3 w-3 shrink-0 rounded-full bg-[#ef7928] ring-4 ring-[#fff0dc]" />

                                                <span>
                                                    <span className="text-sm font-bold text-[#65452e]">
                                                        {label(h.to_status)}
                                                    </span>

                                                    <span className="mt-1 block text-xs text-[#ad9884]">
                                                        {fmt(h.created_at)}
                                                    </span>
                                                </span>
                                            </li>
                                        ))}
                                    </ol>

                                    {data.payment && (
                                        <p className="mt-5 border-t border-[#f0e7dc] pt-4 text-xs leading-6 text-[#987b65]">
                                            การชำระเงิน:{" "}
                                            {data.payment.paid_at
                                                ? `ชำระแล้ว ${fmt(data.payment.paid_at)}`
                                                : "ยังไม่ชำระ"}
                                        </p>
                                    )}
                                </section>
                            </div>
                        </div>
                    )}
                </div>
            </main>

            {/* PAYMENT POPUP */}
            <PaymentPopup
                type={paymentPopup?.type}
                orderNo={o?.order_no}
                message={paymentPopup?.message}
                onClose={() => setPaymentPopup(null)}
            />

            {flow && (
                <ConfirmFlow
                    action={flow}
                    onFinish={() => {
                        setFlow(null);
                        load().catch(() => {});
                    }}
                />
            )}

            {notice && (
                <NoticeModal
                    type={notice.type}
                    title={notice.title}
                    message={notice.message}
                    confirmLabel="ตกลง"
                    onConfirm={() => setNotice(null)}
                />
            )}
        </ShopShell>
    );
}
