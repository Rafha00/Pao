import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Minus, Plus, Trash2, ShoppingBasket, Loader2, ArrowRight } from "lucide-react";
import { cartAPI, setCartQtyAPI, removeCartItemAPI } from "../../api/shopApi.js";
import ShopShell, { notifyCartChanged } from "../../components/ShopShell.jsx";
import NoticeModal from "../../components/NoticeModal.jsx";
import ConfirmFlow, { apiError } from "../../components/ConfirmFlow.jsx";

const baht = (n) => `฿${Number(n).toLocaleString("th-TH", { maximumFractionDigits: 2 })}`;
const PROBLEMS = { unavailable: "ไม่พร้อมจำหน่าย", out_of_stock: "สินค้าหมด", exceeds_stock: "สินค้ามีไม่พอ" };

export default function Cart() {
    const navigate = useNavigate();
    const [cart, setCart] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState(null);
    const [flow, setFlow] = useState(null);

    const load = useCallback(() => {
        setError("");
        cartAPI().then(setCart).catch(() => setError("โหลดตะกร้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"));
    }, []);
    useEffect(() => { load(); }, [load]);

    const apply = (c) => { setCart(c); notifyCartChanged(); };

    const changeQty = async (item, q) => {
        if (busy) return;
        setBusy(true);
        try {
            apply(await setCartQtyAPI(item.product_id, q));
        } catch (e) {
            setNotice({ type: "error", title: "แก้ไขจำนวนไม่สำเร็จ", message: apiError(e) });
            load();
        } finally {
            setBusy(false);
        }
    };

    const remove = (item) =>
        setFlow({
            type: "danger", title: "นำสินค้าออกจากตะกร้า?", text: `"${item.name}" จะถูกนำออกจากตะกร้า`,
            confirmLabel: "นำออก", doneTitle: "นำสินค้าออกแล้ว",
            run: async () => apply(await removeCartItemAPI(item.product_id)),
        });

    return (
        <ShopShell>
            <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
                <h1 className="f-display text-3xl font-bold sm:text-4xl">ตะกร้าสินค้า</h1>

                {error && <p className="mt-6 rounded-2xl bg-red-50 p-5 text-sm text-red-600" role="alert">{error}</p>}
                {!cart && !error && <div className="flex justify-center py-24 text-[#1a2b22]/40"><Loader2 className="animate-spin" size={28} /></div>}

                {cart && cart.items.length === 0 && (
                    <div className="py-24 text-center">
                        <ShoppingBasket size={44} className="mx-auto text-[#c9a56b]" />
                        <p className="mt-4 text-lg font-semibold">ตะกร้าของคุณยังว่างอยู่</p>
                        <Link to="/products" className="mt-6 inline-flex h-12 items-center rounded-full bg-[#f26b1d] px-8 text-sm font-semibold text-white hover:bg-[#e05a0e]">เลือกซื้อสินค้า</Link>
                    </div>
                )}

                {cart && cart.items.length > 0 && (
                    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
                        <ul className="space-y-4">
                            {cart.items.map((it) => (
                                <li key={it.product_id} className="flex gap-4 rounded-2xl border border-[#1a2b22]/10 bg-white p-4">
                                    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#efe9dc]">
                                        {it.image ? <img src={it.image} alt={it.name} loading="lazy" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-[#c9a56b]"><ShoppingBasket size={26} /></div>}
                                    </div>
                                    <div className="flex min-w-0 flex-1 flex-col">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <h2 className="f-display truncate font-bold">{it.name}</h2>
                                                <p className="text-sm text-[#1a2b22]/60">{baht(it.price)} / ชิ้น</p>
                                            </div>
                                            <button onClick={() => remove(it)} aria-label={`นำ ${it.name} ออก`} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#1a2b22]/40 hover:bg-red-50 hover:text-red-500"><Trash2 size={17} /></button>
                                        </div>
                                        {it.problem && (
                                            <p className="mt-1 text-sm font-medium text-red-600">
                                                {PROBLEMS[it.problem]}{it.problem === "exceeds_stock" ? ` (เหลือ ${it.max_qty} ชิ้น)` : ""} กรุณาปรับจำนวนหรือนำออก
                                            </p>
                                        )}
                                        <div className="mt-auto flex items-center justify-between pt-3">
                                            <div className="flex items-center rounded-full border border-[#1a2b22]/15">
                                                <button disabled={busy || it.quantity <= 1} onClick={() => changeQty(it, it.quantity - 1)} aria-label="ลดจำนวน" className="grid h-9 w-9 place-items-center rounded-full hover:bg-[#1a2b22]/5 disabled:opacity-30"><Minus size={15} /></button>
                                                <span className="min-w-[36px] text-center text-sm font-semibold" aria-live="polite">{it.quantity}</span>
                                                <button disabled={busy || it.quantity >= it.max_qty} onClick={() => changeQty(it, it.quantity + 1)} aria-label="เพิ่มจำนวน" className="grid h-9 w-9 place-items-center rounded-full hover:bg-[#1a2b22]/5 disabled:opacity-30"><Plus size={15} /></button>
                                            </div>
                                            <p className="font-bold text-[#17372a]">{baht(it.line_total)}</p>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>

                        <aside className="h-fit rounded-2xl border border-[#1a2b22]/10 bg-white p-6 lg:sticky lg:top-24">
                            <h2 className="f-display text-lg font-bold">สรุปคำสั่งซื้อ</h2>
                            <dl className="mt-4 space-y-3 text-sm">
                                <div className="flex justify-between"><dt className="text-[#1a2b22]/60">ยอดสินค้า</dt><dd>{baht(cart.subtotal)}</dd></div>
                                <div className="flex justify-between"><dt className="text-[#1a2b22]/60">ค่าจัดส่ง</dt><dd>{cart.shipping_fee === 0 ? "ฟรี" : baht(cart.shipping_fee)}</dd></div>
                                <div className="flex justify-between border-t border-[#1a2b22]/10 pt-3 text-base font-bold"><dt>รวมทั้งสิ้น</dt><dd className="text-[#f26b1d]">{baht(cart.total)}</dd></div>
                            </dl>
                            <button
                                disabled={cart.has_problem || busy} onClick={() => navigate("/checkout")}
                                className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#f26b1d] text-sm font-semibold text-white transition hover:bg-[#e05a0e] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                ดำเนินการสั่งซื้อ <ArrowRight size={17} />
                            </button>
                            {cart.has_problem && <p className="mt-3 text-xs text-red-600">มีสินค้าบางรายการที่สั่งซื้อไม่ได้ กรุณาแก้ไขก่อน</p>}
                            <p className="mt-3 text-xs text-[#1a2b22]/45">ราคาและสต็อกจะตรวจสอบอีกครั้งตอนยืนยันคำสั่งซื้อ</p>
                        </aside>
                    </div>
                )}
            </main>

            {flow && <ConfirmFlow action={flow} onFinish={() => setFlow(null)} />}
            {notice && <NoticeModal type={notice.type} title={notice.title} message={notice.message} confirmLabel="ตกลง" onConfirm={() => setNotice(null)} />}
        </ShopShell>
    );
}