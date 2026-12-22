import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2, Plus, MapPin, ShoppingBasket } from "lucide-react";
import { cartAPI, addressesAPI, createAddressAPI, checkoutAPI } from "../../api/shopApi.js";
import ShopShell, { notifyCartChanged } from "../../components/ShopShell.jsx";
import NoticeModal from "../../components/NoticeModal.jsx";
import ConfirmFlow, { apiError } from "../../components/ConfirmFlow.jsx";

const baht = (n) => `฿${Number(n).toLocaleString("th-TH", { maximumFractionDigits: 2 })}`;
const EMPTY = { recipient_name: "", phone: "", address_line: "", subdistrict: "", district: "", province: "", postal_code: "" };
const inputCls = "h-11 w-full rounded-xl border border-[#1a2b22]/15 bg-white px-3.5 text-sm outline-none focus:border-[#f26b1d] focus:ring-4 focus:ring-orange-100";
const fullAddress = (a) => `${a.address_line} ต.${a.subdistrict} อ.${a.district} จ.${a.province} ${a.postal_code}`;

export default function Checkout() {
    const navigate = useNavigate();
    const [cart, setCart] = useState(null);
    const [addresses, setAddresses] = useState(null);
    const [selected, setSelected] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState(EMPTY);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState(null);
    const [flow, setFlow] = useState(null);
    const created = useRef(null);

    const load = useCallback(() => {
        setError("");
        Promise.all([cartAPI(), addressesAPI()])
            .then(([c, a]) => {
                setCart(c);
                setAddresses(a.addresses);
                setSelected((cur) => (a.addresses.some((x) => x.id === cur) ? cur : (a.addresses.find((x) => x.is_default) || a.addresses[0])?.id || ""));
                if (a.addresses.length === 0) setShowForm(true);
            })
            .catch(() => setError("โหลดข้อมูลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"));
    }, []);
    useEffect(() => { load(); }, [load]);

    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

    const saveAddress = async (e) => {
        e.preventDefault();
        if (saving) return;
        setSaving(true);
        try {
            const { address } = await createAddressAPI(form);
            setAddresses((list) => [address, ...(list || [])]);
            setSelected(address.id);
            setForm(EMPTY);
            setShowForm(false);
        } catch (err) {
            setNotice({ type: "error", title: "บันทึกที่อยู่ไม่สำเร็จ", message: apiError(err) });
        } finally {
            setSaving(false);
        }
    };

    const chosen = addresses?.find((a) => a.id === selected);
    const canOrder = !!cart && cart.items.length > 0 && !cart.has_problem && !!chosen;

    const placeOrder = () =>
        setFlow({
            type: "warning", title: "ยืนยันการสั่งซื้อ?",
            text: `ยอดรวม ${baht(cart.total)} จัดส่งถึง ${chosen.recipient_name} ตรวจสอบรายการให้เรียบร้อยก่อนยืนยัน`,
            confirmLabel: "ยืนยันสั่งซื้อ", doneTitle: "สร้างคำสั่งซื้อเรียบร้อย",
            doneText: (r) => `เลขที่คำสั่งซื้อ ${r.order.order_no} กำลังรอชำระเงิน`,
            run: async () => {
                const r = await checkoutAPI(chosen.id);
                created.current = r.order; // เก็บไว้ไปหน้ารายละเอียดหลัง popup ปิด
                notifyCartChanged();
                return r;
            },
        });

    const onFlowFinish = (failed) => {
        setFlow(null);
        if (created.current) navigate(`/orders/${created.current.id}`, { replace: true });
        else if (failed) load(); // สั่งซื้อไม่สำเร็จ (เช่นสต็อกเปลี่ยน) โหลดตะกร้าล่าสุดใหม่
    };

    return (
        <ShopShell>
            <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
                <h1 className="f-display text-3xl font-bold sm:text-4xl">ยืนยันคำสั่งซื้อ</h1>

                {error && <p className="mt-6 rounded-2xl bg-red-50 p-5 text-sm text-red-600" role="alert">{error}</p>}
                {(!cart || !addresses) && !error && <div className="flex justify-center py-24 text-[#1a2b22]/40"><Loader2 className="animate-spin" size={28} /></div>}

                {cart && cart.items.length === 0 && !created.current && (
                    <div className="py-24 text-center">
                        <ShoppingBasket size={44} className="mx-auto text-[#c9a56b]" />
                        <p className="mt-4 text-lg font-semibold">ไม่มีสินค้าในตะกร้า</p>
                        <Link to="/products" className="mt-6 inline-flex h-12 items-center rounded-full bg-[#f26b1d] px-8 text-sm font-semibold text-white">เลือกซื้อสินค้า</Link>
                    </div>
                )}

                {cart && addresses && cart.items.length > 0 && (
                    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
                        <section>
                            <h2 className="f-display text-lg font-bold">ที่อยู่จัดส่ง</h2>

                            <ul className="mt-4 space-y-3" role="radiogroup" aria-label="เลือกที่อยู่จัดส่ง">
                                {addresses.map((a) => (
                                    <li key={a.id}>
                                        <label className={`flex cursor-pointer gap-3 rounded-2xl border bg-white p-4 transition ${selected === a.id ? "border-[#f26b1d] ring-4 ring-orange-100" : "border-[#1a2b22]/10 hover:border-[#1a2b22]/30"}`}>
                                            <input type="radio" name="address" checked={selected === a.id} onChange={() => setSelected(a.id)} className="mt-1 h-4 w-4 accent-[#f26b1d]" />
                                            <span className="min-w-0 text-sm">
                                                <span className="flex items-center gap-2 font-semibold">
                                                    <MapPin size={15} className="text-[#f26b1d]" /> {a.recipient_name}
                                                    {a.is_default && <span className="rounded-full bg-[#17372a] px-2 py-0.5 text-[11px] font-medium text-white">ค่าเริ่มต้น</span>}
                                                </span>
                                                <span className="mt-1 block text-[#1a2b22]/65">{a.phone}</span>
                                                <span className="block leading-6 text-[#1a2b22]/65">{fullAddress(a)}</span>
                                            </span>
                                        </label>
                                    </li>
                                ))}
                            </ul>

                            {!showForm && (
                                <button onClick={() => setShowForm(true)} className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#1a2b22]/15 bg-white px-5 py-2.5 text-sm font-semibold hover:border-[#f26b1d]">
                                    <Plus size={16} /> เพิ่มที่อยู่ใหม่
                                </button>
                            )}

                            {showForm && (
                                <form onSubmit={saveAddress} className="mt-4 space-y-3 rounded-2xl border border-[#1a2b22]/10 bg-white p-5" noValidate>
                                    <p className="font-semibold">ที่อยู่ใหม่</p>
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <input value={form.recipient_name} onChange={set("recipient_name")} maxLength={100} placeholder="ชื่อผู้รับ" aria-label="ชื่อผู้รับ" autoComplete="name" className={inputCls} />
                                        <input value={form.phone} onChange={set("phone")} maxLength={13} inputMode="tel" placeholder="เบอร์โทรศัพท์ 10 หลัก" aria-label="เบอร์โทรศัพท์" autoComplete="tel" className={inputCls} />
                                    </div>
                                    <input value={form.address_line} onChange={set("address_line")} maxLength={200} placeholder="บ้านเลขที่ หมู่ ถนน ซอย" aria-label="ที่อยู่" autoComplete="address-line1" className={inputCls} />
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <input value={form.subdistrict} onChange={set("subdistrict")} maxLength={100} placeholder="ตำบล/แขวง" aria-label="ตำบล/แขวง" className={inputCls} />
                                        <input value={form.district} onChange={set("district")} maxLength={100} placeholder="อำเภอ/เขต" aria-label="อำเภอ/เขต" className={inputCls} />
                                        <input value={form.province} onChange={set("province")} maxLength={100} placeholder="จังหวัด" aria-label="จังหวัด" className={inputCls} />
                                        <input value={form.postal_code} onChange={set("postal_code")} maxLength={5} inputMode="numeric" placeholder="รหัสไปรษณีย์" aria-label="รหัสไปรษณีย์" autoComplete="postal-code" className={inputCls} />
                                    </div>
                                    <div className="flex justify-end gap-2 pt-1">
                                        {addresses.length > 0 && <button type="button" onClick={() => { setShowForm(false); setForm(EMPTY); }} className="rounded-full px-5 py-2.5 text-sm font-semibold text-[#1a2b22]/60 hover:bg-[#1a2b22]/5">ยกเลิก</button>}
                                        <button type="submit" disabled={saving} className="rounded-full bg-[#17372a] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0f2519] disabled:opacity-60">{saving ? "กำลังบันทึก..." : "บันทึกที่อยู่"}</button>
                                    </div>
                                </form>
                            )}
                        </section>

                        <aside className="h-fit rounded-2xl border border-[#1a2b22]/10 bg-white p-6 lg:sticky lg:top-24">
                            <h2 className="f-display text-lg font-bold">สรุปคำสั่งซื้อ</h2>
                            <ul className="mt-4 space-y-2 text-sm">
                                {cart.items.map((it) => (
                                    <li key={it.product_id} className="flex justify-between gap-3">
                                        <span className="min-w-0 truncate text-[#1a2b22]/70">{it.name} × {it.quantity}</span>
                                        <span className="shrink-0">{baht(it.line_total)}</span>
                                    </li>
                                ))}
                            </ul>
                            <dl className="mt-4 space-y-3 border-t border-[#1a2b22]/10 pt-4 text-sm">
                                <div className="flex justify-between"><dt className="text-[#1a2b22]/60">ยอดสินค้า</dt><dd>{baht(cart.subtotal)}</dd></div>
                                <div className="flex justify-between"><dt className="text-[#1a2b22]/60">ค่าจัดส่ง</dt><dd>{cart.shipping_fee === 0 ? "ฟรี" : baht(cart.shipping_fee)}</dd></div>
                                <div className="flex justify-between border-t border-[#1a2b22]/10 pt-3 text-base font-bold"><dt>รวมทั้งสิ้น</dt><dd className="text-[#f26b1d]">{baht(cart.total)}</dd></div>
                            </dl>
                            <button onClick={placeOrder} disabled={!canOrder} className="mt-6 h-12 w-full rounded-full bg-[#f26b1d] text-sm font-semibold text-white transition hover:bg-[#e05a0e] disabled:cursor-not-allowed disabled:opacity-50">
                                ยืนยันสั่งซื้อ
                            </button>
                            {cart.has_problem && <p className="mt-3 text-xs text-red-600">มีสินค้าที่สั่งซื้อไม่ได้ <Link to="/cart" className="underline">กลับไปแก้ไขในตะกร้า</Link></p>}
                            {!chosen && !cart.has_problem && <p className="mt-3 text-xs text-[#1a2b22]/55">กรุณาเลือกหรือเพิ่มที่อยู่จัดส่ง</p>}
                            <p className="mt-3 text-xs text-[#1a2b22]/45">ราคาและสต็อกจะตรวจสอบอีกครั้งโดยระบบตอนยืนยัน</p>
                        </aside>
                    </div>
                )}
            </main>

            {flow && <ConfirmFlow action={flow} onFinish={onFlowFinish} />}
            {notice && <NoticeModal type={notice.type} title={notice.title} message={notice.message} confirmLabel="ตกลง" onConfirm={() => setNotice(null)} />}
        </ShopShell>
    );
}