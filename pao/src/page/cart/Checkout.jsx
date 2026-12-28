
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    Loader2, Plus, MapPin, ShoppingBasket,
    CheckCircle2, PackageCheck, Truck, ShieldCheck,
    ArrowLeft, Phone, UserRound, MapPinned
} from "lucide-react";
import {
    cartAPI, addressesAPI, createAddressAPI, checkoutAPI
} from "../../api/shopApi.js";
import ShopShell, { notifyCartChanged } from "../../components/ShopShell.jsx";
import NoticeModal from "../../components/NoticeModal.jsx";
import ConfirmFlow, { apiError } from "../../components/ConfirmFlow.jsx";

const baht = (n) =>
    `฿${Number(n).toLocaleString("th-TH", { maximumFractionDigits: 2 })}`;

const EMPTY = {
    recipient_name: "",
    phone: "",
    address_line: "",
    subdistrict: "",
    district: "",
    province: "",
    postal_code: ""
};

const inputCls = `
    h-12 w-full rounded-2xl border border-[#eadfce]
    bg-[#fffdf8] px-4 text-sm text-[#49372b]
    outline-none transition-all placeholder:text-[#b6a797]
    focus:border-[#f47a24] focus:bg-white
    focus:ring-4 focus:ring-[#f47a24]/10
`;

const fullAddress = (a) =>
    `${a.address_line} ต.${a.subdistrict} อ.${a.district} จ.${a.province} ${a.postal_code}`;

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

                setSelected((cur) =>
                    a.addresses.some((x) => x.id === cur)
                        ? cur
                        : (
                            a.addresses.find((x) => x.is_default) ||
                            a.addresses[0]
                        )?.id || ""
                );

                if (a.addresses.length === 0) {
                    setShowForm(true);
                }
            })
            .catch(() =>
                setError("โหลดข้อมูลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง")
            );
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const set = (k) => (e) =>
        setForm((f) => ({
            ...f,
            [k]: e.target.value
        }));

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
            setNotice({
                type: "error",
                title: "บันทึกที่อยู่ไม่สำเร็จ",
                message: apiError(err)
            });
        } finally {
            setSaving(false);
        }
    };

    const chosen = addresses?.find((a) => a.id === selected);

    const canOrder =
        !!cart &&
        cart.items.length > 0 &&
        !cart.has_problem &&
        !!chosen;

    const placeOrder = () =>
        setFlow({
            type: "warning",
            title: "ยืนยันการสั่งซื้อ?",
            text: `ยอดรวม ${baht(cart.total)} จัดส่งถึง ${chosen.recipient_name} ตรวจสอบรายการให้เรียบร้อยก่อนยืนยัน`,
            confirmLabel: "ยืนยันสั่งซื้อ",
            doneTitle: "สร้างคำสั่งซื้อเรียบร้อย",
            doneText: (r) =>
                `เลขที่คำสั่งซื้อ ${r.order.order_no} กำลังรอชำระเงิน`,

            run: async () => {
                const r = await checkoutAPI(chosen.id);

                created.current = r.order;
                notifyCartChanged();

                return r;
            }
        });

    const onFlowFinish = (failed) => {
        setFlow(null);

        if (created.current) {
            navigate(`/orders/${created.current.id}`, {
                replace: true
            });
        } else if (failed) {
            load();
        }
    };

    return (
        <ShopShell>
            <main className="min-h-screen bg-[#fffaf0] pb-20">

                {/* HERO */}
                <section className="relative overflow-hidden bg-[#fff0d9]">
                    <div className="absolute -right-20 -top-32 h-80 w-80 rounded-full bg-[#ffc77d]/30 blur-3xl" />
                    <div className="absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-[#f47a24]/10 blur-3xl" />

                    <div className="relative mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">

                        <Link
                            to="/cart"
                            className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-[#9c7251] transition hover:text-[#e96d20]"
                        >
                            <ArrowLeft size={17} />
                            กลับไปยังตะกร้าสินค้า
                        </Link>

                        <div className="flex flex-col justify-between gap-7 md:flex-row md:items-end">
                            <div>
                                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#f4c58e] bg-white/70 px-4 py-2 text-xs font-bold tracking-wide text-[#e87525]">
                                    <PackageCheck size={15} />
                                    ORDER CHECKOUT
                                </div>

                                <h1 className="f-display text-3xl font-bold tracking-tight text-[#543a29] sm:text-5xl">
                                    ยืนยันคำสั่งซื้อ
                                </h1>

                                <p className="mt-3 max-w-xl text-sm leading-7 text-[#987b65] sm:text-base">
                                    อีกเพียงขั้นตอนเดียว
                                    ก็พร้อมส่งมอบความอร่อยถึงหน้าบ้านคุณ
                                </p>
                            </div>

                            <div className="flex items-center gap-3 rounded-2xl border border-white bg-white/70 p-4 shadow-sm">
                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fff0dc] text-[#ef7928]">
                                    <Truck size={25} />
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-[#65452e]">
                                        ส่งตรงถึงหน้าบ้าน
                                    </p>
                                    <p className="mt-1 text-xs text-[#a38a74]">
                                        บริการจัดส่งทั่วประเทศ
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* STEP */}
                        <div className="mt-9 flex max-w-lg items-center gap-3">
                            <div className="flex items-center gap-2 text-[#e87525]">
                                <CheckCircle2 size={20} />
                                <span className="text-xs font-semibold">ตะกร้า</span>
                            </div>

                            <div className="h-px flex-1 bg-[#e8c9a6]" />

                            <div className="flex items-center gap-2 text-[#e87525]">
                                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ef7928] text-xs font-bold text-white">
                                    2
                                </span>
                                <span className="text-xs font-bold">ยืนยันคำสั่งซื้อ</span>
                            </div>

                            <div className="h-px flex-1 bg-[#e8c9a6]" />

                            <div className="flex items-center gap-2 text-[#b6a18d]">
                                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#d9c5ae] text-xs">
                                    3
                                </span>
                                <span className="text-xs">ชำระเงิน</span>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="mx-auto max-w-6xl px-5 pt-9 sm:px-8 sm:pt-12">

                    {/* ERROR */}
                    {error && (
                        <div className="mb-6 rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-600">
                            {error}
                            <button
                                onClick={load}
                                className="ml-3 font-bold underline"
                            >
                                ลองอีกครั้ง
                            </button>
                        </div>
                    )}

                    {/* LOADING */}
                    {(!cart || !addresses) && !error && (
                        <div className="flex flex-col items-center justify-center py-28">
                            <Loader2
                                size={38}
                                className="animate-spin text-[#ef7928]"
                            />
                            <p className="mt-4 text-sm text-[#a38a74]">
                                กำลังเตรียมคำสั่งซื้อของคุณ...
                            </p>
                        </div>
                    )}

                    {/* EMPTY CART */}
                    {cart && cart.items.length === 0 && !created.current && (
                        <div className="rounded-[32px] border border-[#f0e4d3] bg-white px-6 py-20 text-center shadow-sm">
                            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-[#fff0dc] text-[#ed8a39]">
                                <ShoppingBasket size={38} />
                            </div>

                            <h2 className="mt-6 text-xl font-bold text-[#543a29]">
                                ยังไม่มีสินค้าในตะกร้า
                            </h2>

                            <p className="mt-2 text-sm text-[#a38a74]">
                                เลือกความอร่อยที่คุณชื่นชอบก่อนเริ่มสั่งซื้อ
                            </p>

                            <Link
                                to="/products"
                                className="mt-7 inline-flex h-12 items-center justify-center rounded-full bg-[#ef7928] px-8 text-sm font-bold text-white shadow-lg shadow-orange-200 transition hover:-translate-y-0.5 hover:bg-[#df671b]"
                            >
                                เลือกซื้อสินค้า
                            </Link>
                        </div>
                    )}

                    {/* CHECKOUT */}
                    {cart && addresses && cart.items.length > 0 && (
                        <div className="grid items-start gap-7 lg:grid-cols-[1fr_380px]">

                            {/* LEFT */}
                            <div className="space-y-7">

                                {/* ADDRESS */}
                                <section className="rounded-[28px] border border-[#f0e4d3] bg-white p-5 shadow-[0_8px_35px_rgba(105,65,25,0.04)] sm:p-7">

                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fff0dc] text-[#ed7928]">
                                                <MapPin size={23} />
                                            </div>

                                            <div>
                                                <h2 className="text-lg font-bold text-[#543a29]">
                                                    ที่อยู่จัดส่ง
                                                </h2>
                                                <p className="mt-1 text-xs text-[#ad9884]">
                                                    เลือกสถานที่จัดส่งสินค้า
                                                </p>
                                            </div>
                                        </div>

                                        <span className="hidden rounded-full bg-[#fff4e5] px-3 py-1.5 text-xs font-semibold text-[#e77b2e] sm:inline-flex">
                                            {addresses.length} ที่อยู่
                                        </span>
                                    </div>

                                    <ul
                                        className="mt-6 space-y-3"
                                        role="radiogroup"
                                        aria-label="เลือกที่อยู่จัดส่ง"
                                    >
                                        {addresses.map((a) => {
                                            const active = selected === a.id;

                                            return (
                                                <li key={a.id}>
                                                    <label
                                                        className={`group flex cursor-pointer gap-4 rounded-2xl border p-4 transition-all duration-200 sm:p-5 ${
                                                            active
                                                                ? "border-[#f18a39] bg-[#fff9f0] ring-4 ring-[#f18a39]/10"
                                                                : "border-[#eee4d7] bg-white hover:border-[#efb477] hover:bg-[#fffdf9]"
                                                        }`}
                                                    >
                                                        <input
                                                            type="radio"
                                                            name="address"
                                                            checked={active}
                                                            onChange={() => setSelected(a.id)}
                                                            className="mt-1 h-4 w-4 shrink-0 accent-[#ef7928]"
                                                        />

                                                        <div className="min-w-0 flex-1">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <span className="font-bold text-[#543a29]">
                                                                    {a.recipient_name}
                                                                </span>

                                                                {a.is_default && (
                                                                    <span className="rounded-full bg-[#fff0dc] px-2.5 py-1 text-[10px] font-bold text-[#df7628]">
                                                                        ค่าเริ่มต้น
                                                                    </span>
                                                                )}

                                                                {active && (
                                                                    <span className="ml-auto flex items-center gap-1 text-xs font-bold text-[#e77b2e]">
                                                                        <CheckCircle2 size={15} />
                                                                        เลือกแล้ว
                                                                    </span>
                                                                )}
                                                            </div>

                                                            <div className="mt-3 flex items-center gap-2 text-sm text-[#a18b77]">
                                                                <Phone size={14} />
                                                                {a.phone}
                                                            </div>

                                                            <div className="mt-2 flex items-start gap-2 text-sm leading-6 text-[#8c7968]">
                                                                <MapPinned size={15} className="mt-1 shrink-0 text-[#ed8a39]" />
                                                                <span>{fullAddress(a)}</span>
                                                            </div>
                                                        </div>
                                                    </label>
                                                </li>
                                            );
                                        })}
                                    </ul>

                                    {!showForm && (
                                        <button
                                            onClick={() => setShowForm(true)}
                                            className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl border border-dashed border-[#edaa6e] bg-[#fffaf3] px-5 text-sm font-bold text-[#e77b2e] transition hover:border-[#ef7928] hover:bg-[#fff1df]"
                                        >
                                            <Plus size={17} />
                                            เพิ่มที่อยู่จัดส่งใหม่
                                        </button>
                                    )}

                                    {/* ADDRESS FORM */}
                                    {showForm && (
                                        <form
                                            onSubmit={saveAddress}
                                            className="mt-6 rounded-2xl border border-[#f0dfc9] bg-[#fffaf2] p-5 sm:p-6"
                                            noValidate
                                        >
                                            <div className="mb-5 flex items-center gap-3">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ffedd5] text-[#e77b2e]">
                                                    <Plus size={20} />
                                                </div>
                                                <div>
                                                    <h3 className="font-bold text-[#543a29]">
                                                        เพิ่มที่อยู่ใหม่
                                                    </h3>
                                                    <p className="mt-1 text-xs text-[#a38a74]">
                                                        กรอกข้อมูลสำหรับจัดส่งสินค้า
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="space-y-3">
                                                <div className="grid gap-3 sm:grid-cols-2">
                                                    <div>
                                                        <label className="mb-2 block text-xs font-semibold text-[#80674f]">
                                                            ชื่อผู้รับ
                                                        </label>
                                                        <div className="relative">
                                                            <UserRound size={16} className="absolute left-4 top-4 text-[#b69c81]" />
                                                            <input
                                                                required
                                                                value={form.recipient_name}
                                                                onChange={set("recipient_name")}
                                                                maxLength={100}
                                                                placeholder="ชื่อ - นามสกุล"
                                                                autoComplete="name"
                                                                className={`${inputCls} pl-11`}
                                                            />
                                                        </div>
                                                    </div>

                                                    <div>
                                                        <label className="mb-2 block text-xs font-semibold text-[#80674f]">
                                                            เบอร์โทรศัพท์
                                                        </label>
                                                        <input
                                                            required
                                                            value={form.phone}
                                                            onChange={set("phone")}
                                                            maxLength={13}
                                                            inputMode="tel"
                                                            placeholder="เบอร์โทรศัพท์ 10 หลัก"
                                                            autoComplete="tel"
                                                            className={inputCls}
                                                        />
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="mb-2 block text-xs font-semibold text-[#80674f]">
                                                        บ้านเลขที่ / ถนน / ซอย
                                                    </label>
                                                    <input
                                                        required
                                                        value={form.address_line}
                                                        onChange={set("address_line")}
                                                        maxLength={200}
                                                        placeholder="บ้านเลขที่ หมู่ ถนน ซอย"
                                                        autoComplete="address-line1"
                                                        className={inputCls}
                                                    />
                                                </div>

                                                <div className="grid gap-3 sm:grid-cols-2">
                                                    <input
                                                        required
                                                        value={form.subdistrict}
                                                        onChange={set("subdistrict")}
                                                        maxLength={100}
                                                        placeholder="ตำบล / แขวง"
                                                        className={inputCls}
                                                    />

                                                    <input
                                                        required
                                                        value={form.district}
                                                        onChange={set("district")}
                                                        maxLength={100}
                                                        placeholder="อำเภอ / เขต"
                                                        className={inputCls}
                                                    />

                                                    <input
                                                        required
                                                        value={form.province}
                                                        onChange={set("province")}
                                                        maxLength={100}
                                                        placeholder="จังหวัด"
                                                        className={inputCls}
                                                    />

                                                    <input
                                                        required
                                                        value={form.postal_code}
                                                        onChange={set("postal_code")}
                                                        maxLength={5}
                                                        inputMode="numeric"
                                                        placeholder="รหัสไปรษณีย์"
                                                        autoComplete="postal-code"
                                                        className={inputCls}
                                                    />
                                                </div>
                                            </div>

                                            <div className="mt-5 flex justify-end gap-2">
                                                {addresses.length > 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setShowForm(false);
                                                            setForm(EMPTY);
                                                        }}
                                                        className="rounded-xl px-5 py-3 text-sm font-semibold text-[#987b65] transition hover:bg-[#f2e8d9]"
                                                    >
                                                        ยกเลิก
                                                    </button>
                                                )}

                                                <button
                                                    type="submit"
                                                    disabled={saving}
                                                    className="inline-flex items-center gap-2 rounded-xl bg-[#ef7928] px-6 py-3 text-sm font-bold text-white shadow-md shadow-orange-100 transition hover:bg-[#df671b] disabled:opacity-50"
                                                >
                                                    {saving && (
                                                        <Loader2 size={16} className="animate-spin" />
                                                    )}
                                                    {saving ? "กำลังบันทึก..." : "บันทึกที่อยู่"}
                                                </button>
                                            </div>
                                        </form>
                                    )}
                                </section>

                                {/* DELIVERY INFO */}
                                <section className="flex gap-4 rounded-[24px] border border-[#f2e2cd] bg-[#fff4e4] p-5">
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[#ed7928] shadow-sm">
                                        <Truck size={22} />
                                    </div>

                                    <div>
                                        <h3 className="text-sm font-bold text-[#65452e]">
                                            ความอร่อยกำลังเดินทาง
                                        </h3>
                                        <p className="mt-1 text-xs leading-6 text-[#a18b77]">
                                            เราพร้อมจัดส่งสินค้าของคุณอย่างใส่ใจ
                                            เพื่อให้ได้รับความอร่อยถึงมือ
                                        </p>
                                    </div>
                                </section>
                            </div>

                            {/* RIGHT - SUMMARY */}
                            <aside className="lg:sticky lg:top-24">
                                <div className="overflow-hidden rounded-[28px] border border-[#f0e1ce] bg-white shadow-[0_12px_45px_rgba(105,65,25,0.07)]">

                                    <div className="relative overflow-hidden bg-[#ed7928] px-6 py-6 text-white">
                                        <div className="absolute -right-8 -top-12 h-36 w-36 rounded-full border-[20px] border-white/10" />
                                        <div className="relative flex items-center gap-3">
                                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20">
                                                <ShoppingBasket size={23} />
                                            </div>

                                            <div>
                                                <h2 className="text-lg font-bold">
                                                    สรุปคำสั่งซื้อ
                                                </h2>
                                                <p className="mt-1 text-xs text-white/75">
                                                    ตรวจสอบรายการสินค้าของคุณ
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-6">
                                        <div className="mb-4 flex items-center justify-between">
                                            <span className="text-sm font-bold text-[#65452e]">
                                                รายการสินค้า
                                            </span>
                                            <span className="rounded-full bg-[#fff2df] px-3 py-1 text-xs font-semibold text-[#e77b2e]">
                                                {cart.items.length} รายการ
                                            </span>
                                        </div>

                                        <ul className="max-h-72 space-y-4 overflow-y-auto pr-1">
                                            {cart.items.map((it) => (
                                                <li
                                                    key={it.product_id}
                                                    className="flex items-start justify-between gap-3"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-semibold text-[#65452e]">
                                                            {it.name}
                                                        </p>
                                                        <p className="mt-1 text-xs text-[#ae9881]">
                                                            จำนวน {it.quantity} ชิ้น
                                                        </p>
                                                    </div>

                                                    <span className="shrink-0 text-sm font-bold text-[#76563e]">
                                                        {baht(it.line_total)}
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>

                                        <div className="my-5 border-t border-dashed border-[#eadfce]" />

                                        <dl className="space-y-4 text-sm">
                                            <div className="flex justify-between">
                                                <dt className="text-[#a18b77]">
                                                    ยอดสินค้า
                                                </dt>
                                                <dd className="font-semibold text-[#65452e]">
                                                    {baht(cart.subtotal)}
                                                </dd>
                                            </div>

                                            <div className="flex justify-between">
                                                <dt className="text-[#a18b77]">
                                                    ค่าจัดส่ง
                                                </dt>
                                                <dd className={`font-semibold ${cart.shipping_fee === 0 ? "text-[#e77b2e]" : "text-[#65452e]"}`}>
                                                    {cart.shipping_fee === 0
                                                        ? "ฟรี"
                                                        : baht(cart.shipping_fee)}
                                                </dd>
                                            </div>
                                        </dl>

                                        <div className="my-5 border-t border-[#eee2d3]" />

                                        <div className="flex items-center justify-between gap-3">
                                            <div>
                                                <p className="text-sm font-bold text-[#65452e]">
                                                    ยอดชำระทั้งหมด
                                                </p>
                                                <p className="mt-1 text-[11px] text-[#ae9881]">
                                                    รวมค่าจัดส่งแล้ว
                                                </p>
                                            </div>

                                            <span className="text-2xl font-extrabold tracking-tight text-[#ed7928]">
                                                {baht(cart.total)}
                                            </span>
                                        </div>

                                        {/* SELECTED ADDRESS */}
                                        {chosen && (
                                            <div className="mt-5 rounded-2xl bg-[#fff8ee] p-4">
                                                <div className="flex items-center gap-2 text-xs font-bold text-[#e77b2e]">
                                                    <MapPin size={15} />
                                                    จัดส่งถึง
                                                </div>

                                                <p className="mt-2 text-sm font-bold text-[#65452e]">
                                                    {chosen.recipient_name}
                                                </p>

                                                <p className="mt-1 text-xs leading-6 text-[#a18b77]">
                                                    {chosen.phone}
                                                    <br />
                                                    {fullAddress(chosen)}
                                                </p>
                                            </div>
                                        )}

                                        {/* ORDER BUTTON */}
                                        <button
                                            onClick={placeOrder}
                                            disabled={!canOrder}
                                            className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#ef7928] text-sm font-bold text-white shadow-lg shadow-orange-200/70 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#dc671c] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
                                        >
                                            <ShieldCheck size={19} />
                                            ยืนยันคำสั่งซื้อ
                                        </button>

                                        {cart.has_problem && (
                                            <p className="mt-3 text-center text-xs text-red-500">
                                                มีสินค้าที่สั่งซื้อไม่ได้{" "}
                                                <Link
                                                    to="/cart"
                                                    className="font-bold underline"
                                                >
                                                    กลับไปแก้ไข
                                                </Link>
                                            </p>
                                        )}

                                        {!chosen && !cart.has_problem && (
                                            <p className="mt-3 text-center text-xs text-[#bd9270]">
                                                กรุณาเลือกหรือเพิ่มที่อยู่จัดส่ง
                                            </p>
                                        )}

                                        <div className="mt-5 flex items-start gap-2 rounded-xl bg-[#faf7f1] p-3">
                                            <ShieldCheck
                                                size={16}
                                                className="mt-0.5 shrink-0 text-[#c49b68]"
                                            />
                                            <p className="text-[11px] leading-5 text-[#a18b77]">
                                                ราคาและสต็อกจะได้รับการตรวจสอบอีกครั้งโดยระบบก่อนสร้างคำสั่งซื้อ
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <p className="mt-4 text-center text-xs text-[#b5a18d]">
                                    ขอบคุณที่เลือกใช้บริการของเรา
                                </p>
                            </aside>
                        </div>
                    )}
                </div>
            </main>

            {flow && (
                <ConfirmFlow
                    action={flow}
                    onFinish={onFlowFinish}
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
