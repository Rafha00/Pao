import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useOutletContext } from "react-router-dom";
import { Search, X, Plus, ImagePlus, Star, Trash2, Package } from "lucide-react";
import {
    adminCategoriesAPI, adminProductsAPI, adminProductAPI, adminCreateProductAPI, adminUpdateProductAPI,
    adminUploadImageAPI, adminSetPrimaryImageAPI, adminDeleteImageAPI,
} from "../../api/adminApi";
import NoticeModal from "../../components/NoticeModal";
import ConfirmFlow from "./ConfirmFlow";
import { Badge, Pager, Spinner, apiError, fmtDate } from "./ui";

const baht = (n) => `฿${Number(n).toLocaleString("th-TH", { maximumFractionDigits: 2 })}`;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const EMPTY = { name: "", category_id: "", price: "", stock_qty: "0", weight_grams: "", video_url: "", description: "", is_active: true };

const toForm = (p) => ({
    name: p.name ?? "",
    category_id: p.category_id ?? "",
    price: String(p.price ?? ""),
    stock_qty: String(p.stock_qty ?? 0),
    weight_grams: p.weight_grams == null ? "" : String(p.weight_grams),
    video_url: p.video_url ?? "",
    description: p.description ?? "",
    is_active: !!p.is_active,
});

function StockBadge({ qty, low }) {
    if (qty <= 0) return <Badge tone="red">หมด</Badge>;
    if (qty <= low) return <Badge tone="amber">เหลือน้อย ({qty})</Badge>;
    return <Badge tone="green">{qty.toLocaleString("th-TH")}</Badge>;
}

const inputCls = "h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100 disabled:bg-gray-50 disabled:text-gray-500";

function Field({ label, hint, children }) {
    return (
        <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-gray-700">{label}</span>
            {children}
            {hint && <span className="mt-1 block text-xs text-gray-400">{hint}</span>}
        </label>
    );
}

/* ---------------- ฟอร์มสินค้า (เพิ่ม/แก้ไข/ดู) ---------------- */
function ProductForm({ productId, categories, canEdit, onClose, onSaved }) {
    const [id, setId] = useState(productId);
    const [loading, setLoading] = useState(!!productId);
    const [loadError, setLoadError] = useState("");
    const [form, setForm] = useState(EMPTY);
    const [images, setImages] = useState([]);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [notice, setNotice] = useState(null);
    const [flow, setFlow] = useState(null);
    const initial = useRef(JSON.stringify(EMPTY));
    const fileRef = useRef(null);
    const closeRef = useRef(null);

    const apply = (p) => {
        const f = toForm(p);
        setForm(f);
        initial.current = JSON.stringify(f);
        setImages(p.images || []);
    };

    useEffect(() => {
        if (!productId) return;
        adminProductAPI(productId)
            .then(({ product }) => { apply(product); setLoading(false); })
            .catch((e) => { setLoadError(apiError(e)); setLoading(false); });
    }, [productId]);

    const reloadImages = useCallback(() => {
        if (!id) return;
        return adminProductAPI(id)
            .then(({ product }) => setImages(product.images || []))
            .catch(() => {});
    }, [id]);

    const dirty = canEdit && JSON.stringify(form) !== initial.current;
    const locked = !!(flow || notice);

    const requestClose = useCallback(() => {
        if (!dirty) return onClose();
        setFlow({
            type: "warning", title: "ละทิ้งการแก้ไข?", text: "การเปลี่ยนแปลงที่ยังไม่ได้บันทึกจะหายไป",
            confirmLabel: "ละทิ้ง", cancelText: "กลับไปแก้ไขต่อ", silentSuccess: true,
            run: async () => {}, onDone: onClose,
        });
    }, [dirty, onClose]);

    useEffect(() => {
        closeRef.current?.focus();
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => { document.body.style.overflow = prev; };
    }, []);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === "Escape" && !locked) requestClose();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [locked, requestClose]);

    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

    const save = async (e) => {
        e.preventDefault();
        if (saving || !canEdit) return;

        const price = Number(form.price);
        const stock = Number(form.stock_qty);
        const weight = form.weight_grams === "" ? null : Number(form.weight_grams);
       const rawCategory = String(form.category_id ?? "").trim();
const numericCategory = Number(rawCategory);
const categoryId = Number.isInteger(numericCategory) && numericCategory > 0 ? numericCategory : rawCategory;

const err =
    !form.name.trim() ? "กรุณากรอกชื่อสินค้า"
    : !rawCategory ? "กรุณาเลือกหมวดหมู่สินค้า"
    : form.price === "" || !Number.isFinite(price) || price < 0 ? "ราคาไม่ถูกต้อง"
    : !Number.isInteger(stock) || stock < 0 ? "จำนวนสต็อกต้องเป็นจำนวนเต็มตั้งแต่ 0"
    : weight !== null && (!Number.isInteger(weight) || weight < 0) ? "น้ำหนักต้องเป็นจำนวนเต็ม (กรัม)"
    : form.video_url && !/^https:\/\//i.test(form.video_url.trim()) ? "ลิงก์วิดีโอต้องขึ้นต้นด้วย https://"
    : "";

        if (err) return setNotice({ type: "error", title: "ข้อมูลไม่ถูกต้อง", message: err });

        const body = {
            name: form.name.trim(),
            category_id: categoryId,
            price,
            stock_qty: stock,
            weight_grams: weight,
            video_url: form.video_url.trim() || null,
            description: form.description.trim() || null,
            is_active: form.is_active,
        };

        setSaving(true);
        try {
            const creating = !id;
            const { product } = creating ? await adminCreateProductAPI(body) : await adminUpdateProductAPI(id, body);
            if (creating) setId(product.id);
            apply(product);
            onSaved();
            setNotice({
                type: "success", autoCloseMs: 2800,
                title: creating ? "เพิ่มสินค้าเรียบร้อย" : "บันทึกการแก้ไขเรียบร้อย",
                message: creating ? "คุณสามารถอัปโหลดรูปสินค้าได้เลย" : "การเปลี่ยนแปลงถูกบันทึกลงประวัติการกระทำแล้ว",
            });
        } catch (e2) {
            setNotice({ type: "error", title: "บันทึกไม่สำเร็จ", message: apiError(e2) });
        } finally {
            setSaving(false);
        }
    };

    const pickFile = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file || !id) return;
        if (!IMAGE_TYPES.includes(file.type)) return setNotice({ type: "error", title: "ไฟล์ไม่ถูกต้อง", message: "รองรับเฉพาะ JPG, PNG หรือ WebP" });
        if (file.size > 5 * 1024 * 1024) return setNotice({ type: "error", title: "ไฟล์ใหญ่เกินไป", message: "ขนาดไฟล์ต้องไม่เกิน 5 MB" });
        setUploading(true);
        try {
            await adminUploadImageAPI(id, file);
            await reloadImages();
            onSaved();
            setNotice({ type: "success", title: "อัปโหลดรูปเรียบร้อย", autoCloseMs: 1800 });
        } catch (e2) {
            setNotice({ type: "error", title: "อัปโหลดไม่สำเร็จ", message: apiError(e2) });
        } finally {
            setUploading(false);
        }
    };

    const makePrimary = async (imageId) => {
        try {
            await adminSetPrimaryImageAPI(id, imageId);
            await reloadImages();
            onSaved();
            setNotice({ type: "success", title: "เปลี่ยนรูปหลักเรียบร้อย", autoCloseMs: 1500 });
        } catch (e2) {
            setNotice({ type: "error", title: "ดำเนินการไม่สำเร็จ", message: apiError(e2) });
        }
    };

    const removeImage = (imageId) =>
        setFlow({
            type: "danger", title: "ลบรูปนี้?", text: "รูปจะถูกลบออกจากสินค้าและที่เก็บไฟล์อย่างถาวร",
            confirmLabel: "ลบรูป", doneTitle: "ลบรูปเรียบร้อย",
            run: () => adminDeleteImageAPI(id, imageId),
            onDone: () => { reloadImages(); onSaved(); },
        });

    return createPortal(
        <>
            <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && !locked && requestClose()}>
                <div role="dialog" aria-modal="true" aria-label="ข้อมูลสินค้า" className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
                    <div className="flex items-start justify-between gap-4">
                        <h2 className="text-xl font-bold">{!productId && !id ? "เพิ่มสินค้า" : canEdit ? "แก้ไขสินค้า" : "ข้อมูลสินค้า"}</h2>
                        <button ref={closeRef} onClick={requestClose} aria-label="ปิด" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-gray-400 hover:bg-gray-100"><X size={18} /></button>
                    </div>

                    {loading && <Spinner />}
                    {loadError && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600" role="alert">{loadError}</p>}

                    {!loading && !loadError && (
                        <form onSubmit={save} className="mt-5 space-y-4" noValidate>
                            <Field label="ชื่อสินค้า">
                                <input value={form.name} onChange={set("name")} maxLength={150} disabled={!canEdit} className={inputCls} placeholder="เช่น ซาลาเปาหมูสับ" />
                            </Field>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field label="หมวดหมู่">
                                    <select value={form.category_id} onChange={set("category_id")} disabled={!canEdit} className={inputCls}>
                                        <option value="">เลือกหมวดหมู่</option>
                                        {categories.map((c) => (
                                            <option key={c.id} value={c.id} disabled={c.is_active === false && c.id !== form.category_id}>
                                                {c.name}{c.is_active === false ? " (ปิดใช้งาน)" : ""}
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                                <Field label="ราคา (บาท)">
                                    <input value={form.price} onChange={set("price")} inputMode="decimal" disabled={!canEdit} className={inputCls} placeholder="0.00" />
                                </Field>
                                <Field label="จำนวนสต็อก">
                                    <input value={form.stock_qty} onChange={set("stock_qty")} inputMode="numeric" disabled={!canEdit} className={inputCls} />
                                </Field>
                                <Field label="น้ำหนัก (กรัม)" hint="ใช้คำนวณค่าจัดส่งภายหลัง">
                                    <input value={form.weight_grams} onChange={set("weight_grams")} inputMode="numeric" disabled={!canEdit} className={inputCls} />
                                </Field>
                            </div>

                            <Field label="ลิงก์วิดีโอ (ไม่บังคับ)" hint="ต้องขึ้นต้นด้วย https://">
                                <input value={form.video_url} onChange={set("video_url")} maxLength={500} disabled={!canEdit} className={inputCls} placeholder="https://..." />
                            </Field>

                            <Field label="คำอธิบาย">
                                <textarea value={form.description} onChange={set("description")} maxLength={5000} rows={4} disabled={!canEdit}
                                    className="w-full rounded-xl border border-gray-200 p-3.5 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100 disabled:bg-gray-50" />
                            </Field>

                            <label className="flex items-center gap-3 text-sm">
                                <input type="checkbox" checked={form.is_active} disabled={!canEdit}
                                    onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} className="h-4 w-4 accent-orange-500" />
                                แสดงสินค้านี้ในหน้าร้าน
                            </label>

                            {canEdit && (
                                <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
                                    <button type="button" onClick={requestClose} className="rounded-xl px-5 py-2.5 text-sm font-semibold text-gray-500 hover:bg-gray-100">ปิด</button>
                                    <button type="submit" disabled={saving || !dirty} className="rounded-xl bg-orange-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50">
                                        {saving ? "กำลังบันทึก..." : id ? "บันทึกการแก้ไข" : "เพิ่มสินค้า"}
                                    </button>
                                </div>
                            )}
                        </form>
                    )}

                    {/* รูปสินค้า: ต้องบันทึกสินค้าก่อนจึงมี id สำหรับอัปโหลด */}
                    {!loading && !loadError && (
                        <div className="mt-6 border-t border-gray-100 pt-5">
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-semibold">รูปสินค้า ({images.length}/8)</p>
                                {canEdit && id && images.length < 8 && (
                                    <>
                                        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pickFile} />
                                        <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()}
                                            className="flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold hover:border-orange-300 hover:text-orange-600 disabled:opacity-50">
                                            <ImagePlus size={16} /> {uploading ? "กำลังอัปโหลด..." : "เพิ่มรูป"}
                                        </button>
                                    </>
                                )}
                            </div>
                            {canEdit && !id && <p className="mt-3 text-sm text-gray-400">บันทึกสินค้าก่อน จึงจะอัปโหลดรูปได้</p>}
                            {id && images.length === 0 && <p className="mt-3 text-sm text-gray-400">ยังไม่มีรูป รองรับ JPG, PNG, WebP ไม่เกิน 5 MB</p>}

                            <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                {images.map((im) => (
                                    <li key={im.id} className="overflow-hidden rounded-xl border border-gray-100">
                                        <div className="relative aspect-square bg-gray-50">
                                            <img src={im.url} alt="รูปสินค้า" loading="lazy" className="h-full w-full object-cover" />
                                            {im.is_primary && <span className="absolute left-2 top-2 rounded-full bg-orange-500 px-2 py-0.5 text-[11px] font-semibold text-white">รูปหลัก</span>}
                                        </div>
                                        {canEdit && (
                                            <div className="flex divide-x divide-gray-100 text-xs">
                                                <button type="button" disabled={im.is_primary} onClick={() => makePrimary(im.id)} title="ตั้งเป็นรูปหลัก" aria-label="ตั้งเป็นรูปหลัก"
                                                    className="flex flex-1 items-center justify-center gap-1 py-2 hover:bg-gray-50 disabled:opacity-40"><Star size={13} /> หลัก</button>
                                                <button type="button" onClick={() => removeImage(im.id)} title="ลบรูป" aria-label="ลบรูป"
                                                    className="flex flex-1 items-center justify-center gap-1 py-2 text-red-500 hover:bg-red-50"><Trash2 size={13} /> ลบ</button>
                                            </div>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            </div>

            {flow && <ConfirmFlow action={flow} onFinish={() => setFlow(null)} />}
            {notice && (
                <NoticeModal type={notice.type} title={notice.title} message={notice.message}
                    confirmLabel="ตกลง" autoCloseMs={notice.autoCloseMs} onConfirm={() => setNotice(null)} />
            )}
        </>,
        document.body
    );
}

/* ---------------- หน้ารายการสินค้า ---------------- */
export default function AdminProducts() {
    const { permissions } = useOutletContext();
    const canEdit = permissions.includes("products.edit");

    const [filters, setFilters] = useState({ q: "", category: "", status: "", stock: "" });
    const [debouncedQ, setDebouncedQ] = useState("");
    const [page, setPage] = useState(1);
    const [data, setData] = useState(null);
    const [categories, setCategories] = useState([]);
    const [error, setError] = useState("");
    const [form, setForm] = useState(null);
    const [flow, setFlow] = useState(null);
    const closeForm = useCallback(() => setForm(null), []);

    useEffect(() => {
        adminCategoriesAPI()
            .then((d) => setCategories(d.categories || []))
            .catch(() => setCategories([]));
    }, []);

    useEffect(() => {
        const t = setTimeout(() => { setDebouncedQ(filters.q); setPage(1); }, 400);
        return () => clearTimeout(t);
    }, [filters.q]);

    const load = useCallback(() => {
        setError("");
        adminProductsAPI({
            q: debouncedQ || undefined, category: filters.category || undefined,
            status: filters.status || undefined, stock: filters.stock || undefined, page, pageSize: 20,
        }).then(setData).catch((e) => setError(apiError(e)));
    }, [debouncedQ, filters.category, filters.status, filters.stock, page]);

    useEffect(() => { load(); }, [load]);

    const setFilter = (k) => (e) => { setFilters((f) => ({ ...f, [k]: e.target.value })); if (k !== "q") setPage(1); };
    const selectCls = "h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100";

    const toggleActive = (p) =>
        setFlow({
            type: p.is_active ? "danger" : "warning",
            title: p.is_active ? "ซ่อนสินค้านี้?" : "แสดงสินค้านี้?",
            text: p.is_active ? `"${p.name}" จะไม่แสดงในหน้าร้านจนกว่าจะเปิดแสดงอีกครั้ง` : `"${p.name}" จะกลับมาแสดงในหน้าร้าน`,
            confirmLabel: p.is_active ? "ซ่อนสินค้า" : "แสดงสินค้า",
            doneTitle: p.is_active ? "ซ่อนสินค้าเรียบร้อย" : "แสดงสินค้าเรียบร้อย",
            run: () => adminUpdateProductAPI(p.id, { is_active: !p.is_active }),
            onDone: load,
        });

    return (
        <div>
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold">สินค้า</h1>
                    <p className="mt-1 text-sm text-gray-400">จัดการเมนู ราคา สต็อก และรูปภาพ{canEdit ? "" : " (ดูอย่างเดียว)"}</p>
                </div>
                {canEdit && (
                    <button onClick={() => setForm({ id: null })} className="flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 hover:bg-orange-600">
                        <Plus size={18} /> เพิ่มสินค้า
                    </button>
                )}
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto]">
                <div className="relative">
                    <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input value={filters.q} onChange={setFilter("q")} maxLength={50} aria-label="ค้นหาสินค้า" placeholder="ค้นหาชื่อสินค้า"
                        className="h-11 w-full rounded-xl border border-gray-200 bg-white pl-11 pr-4 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" />
                </div>
                <select value={filters.category} onChange={setFilter("category")} className={selectCls} aria-label="กรองตามหมวดหมู่">
                    <option value="">ทุกหมวดหมู่</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select value={filters.status} onChange={setFilter("status")} className={selectCls} aria-label="กรองตามสถานะ">
                    <option value="">ทุกสถานะ</option>
                    <option value="active">แสดงอยู่</option>
                    <option value="inactive">ซ่อนอยู่</option>
                </select>
                <select value={filters.stock} onChange={setFilter("stock")} className={selectCls} aria-label="กรองตามสต็อก">
                    <option value="">สต็อกทั้งหมด</option>
                    <option value="low">เหลือน้อย</option>
                    <option value="out">หมด</option>
                </select>
            </div>

            {error && <p className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-600" role="alert">{error}</p>}

            <div className="mt-5 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
                {!data && !error && <Spinner />}
                {data && (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[720px] text-left text-sm">
                                <thead className="bg-gray-50 text-xs text-gray-500">
                                    <tr>
                                        <th className="px-4 py-3 font-medium">สินค้า</th>
                                        <th className="px-4 py-3 font-medium">ราคา</th>
                                        <th className="px-4 py-3 font-medium">สต็อก</th>
                                        <th className="px-4 py-3 font-medium">สถานะ</th>
                                        <th className="hidden px-4 py-3 font-medium lg:table-cell">อัปเดตล่าสุด</th>
                                        <th className="px-4 py-3" />
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {data.products.map((p) => (
                                        <tr key={p.id} className="hover:bg-gray-50/60">
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-orange-50 text-orange-300">
                                                        {p.primary_image ? <img src={p.primary_image} alt="" loading="lazy" className="h-full w-full object-cover" /> : <Package size={20} />}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="truncate font-medium">{p.name}</p>
                                                        <p className="text-xs text-gray-400">{p.category?.name || "ไม่ระบุหมวดหมู่"}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 font-semibold">{baht(p.price)}</td>
                                            <td className="px-4 py-3"><StockBadge qty={p.stock_qty} low={data.lowStock} /></td>
                                            <td className="px-4 py-3"><Badge tone={p.is_active ? "green" : "gray"}>{p.is_active ? "แสดงอยู่" : "ซ่อนอยู่"}</Badge></td>
                                            <td className="hidden px-4 py-3 text-gray-500 lg:table-cell">{fmtDate(p.updated_at)}</td>
                                            <td className="px-4 py-3">
                                                <div className="flex justify-end gap-2">
                                                    <button onClick={() => setForm({ id: p.id })} className="rounded-lg border border-gray-200 px-3.5 py-2 text-xs font-semibold hover:border-orange-300 hover:text-orange-600">{canEdit ? "แก้ไข" : "ดู"}</button>
                                                    {canEdit && (
                                                        <button onClick={() => toggleActive(p)} className="rounded-lg border border-gray-200 px-3.5 py-2 text-xs font-semibold text-gray-500 hover:bg-gray-50">
                                                            {p.is_active ? "ซ่อน" : "แสดง"}
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {data.products.length === 0 && (
                                        <tr><td colSpan={6} className="px-4 py-14 text-center text-gray-400">ไม่พบสินค้าที่ตรงกับเงื่อนไข</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <Pager page={data.page} pageSize={data.pageSize} total={data.total} onChange={setPage} />
                    </>
                )}
            </div>

            {form && <ProductForm productId={form.id} categories={categories} canEdit={canEdit} onClose={closeForm} onSaved={load} />}
            {flow && <ConfirmFlow action={flow} onFinish={() => setFlow(null)} />}
        </div>
    );
}