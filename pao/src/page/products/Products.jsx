import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Search, X, PlayCircle, ShoppingBasket, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { productsAPI, categoriesAPI } from "../../api/shopApi";

const css = `
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@300;400;500;600&family=Prompt:wght@500;600;700&display=swap');
.shop-root{font-family:'IBM Plex Sans Thai',system-ui,sans-serif}
.f-display{font-family:'Prompt','IBM Plex Sans Thai',sans-serif;letter-spacing:-.02em}
@keyframes pr-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.pr-in{animation:pr-in .5s cubic-bezier(.16,1,.3,1) both}
.pr-card img{transition:transform .8s cubic-bezier(.2,.8,.2,1)}
.pr-card:hover img{transform:scale(1.05)}
@media (prefers-reduced-motion:reduce){.pr-in{animation:none}.pr-card img{transition:none}}
`;

const baht = (n) => `฿${Number(n).toLocaleString("th-TH", { maximumFractionDigits: 2 })}`;

function Placeholder() {
    return <div className="grid h-full w-full place-items-center bg-[#efe9dc] text-[#c9a56b]"><ShoppingBasket size={42} /></div>;
}

/* ---------------- รายละเอียดสินค้า ---------------- */
function ProductDialog({ product, onClose }) {
    const closeRef = useRef(null);
    const [active, setActive] = useState(product.primary_image);

    useEffect(() => {
        closeRef.current?.focus();
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const onKey = (e) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", onKey);
        return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", onKey); };
    }, [onClose]);

    const video = typeof product.video_url === "string" && product.video_url.startsWith("https://") ? product.video_url : null;

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div role="dialog" aria-modal="true" aria-label={product.name} className="shop-root max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-t-[2rem] bg-white shadow-2xl sm:rounded-[2rem]">
                <div className="grid sm:grid-cols-2">
                    <div className="bg-[#f8f6f1] p-4">
                        <div className="aspect-square overflow-hidden rounded-2xl">
                            {active ? <img src={active} alt={product.name} className="h-full w-full object-cover" /> : <Placeholder />}
                        </div>
                        {product.images.length > 1 && (
                            <ul className="mt-3 flex gap-2 overflow-x-auto">
                                {product.images.map((im) => (
                                    <li key={im.id}>
                                        <button onClick={() => setActive(im.url)} aria-label="ดูรูปนี้"
                                            className={`h-16 w-16 overflow-hidden rounded-lg border-2 ${active === im.url ? "border-[#f26b1d]" : "border-transparent"}`}>
                                            <img src={im.url} alt="" loading="lazy" className="h-full w-full object-cover" />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div className="relative flex flex-col p-6 sm:p-8">
                        <button ref={closeRef} onClick={onClose} aria-label="ปิด" className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full text-gray-400 hover:bg-gray-100"><X size={18} /></button>
                        {product.category && <p className="text-sm font-semibold text-[#f26b1d]">{product.category.name}</p>}
                        <h2 className="f-display mt-1 pr-8 text-2xl font-bold text-[#1a2b22]">{product.name}</h2>
                        <p className="f-display mt-3 text-3xl font-bold text-[#f26b1d]">{baht(product.price)}</p>
                        {product.description && <p className="mt-4 whitespace-pre-line text-sm leading-7 text-[#1a2b22]/70">{product.description}</p>}

                        {video && (
                            <a href={video} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#17372a] hover:text-[#f26b1d]">
                                <PlayCircle size={18} /> ดูวิดีโอสินค้า
                            </a>
                        )}

                        <div className="mt-auto pt-6">
                            {!product.in_stock && <p className="mb-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-medium text-red-600">สินค้าหมดชั่วคราว</p>}
                            <button disabled className="h-12 w-full cursor-not-allowed rounded-full bg-[#f26b1d]/50 text-sm font-semibold text-white">
                                ระบบสั่งซื้อกำลังจะเปิดให้บริการ
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}

/* ---------------- หน้าสินค้า ---------------- */
export default function Products() {
    const [categories, setCategories] = useState([]);
    const [category, setCategory] = useState("");
    const [q, setQ] = useState("");
    const [debouncedQ, setDebouncedQ] = useState("");
    const [page, setPage] = useState(1);
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [selected, setSelected] = useState(null);
    const closeDialog = useCallback(() => setSelected(null), []);

    useEffect(() => { categoriesAPI().then((d) => setCategories(d.categories)).catch(() => {}); }, []);
    useEffect(() => {
        const t = setTimeout(() => { setDebouncedQ(q); setPage(1); }, 400);
        return () => clearTimeout(t);
    }, [q]);

    useEffect(() => {
        setError("");
        productsAPI({ q: debouncedQ || undefined, category: category || undefined, page, pageSize: 12 })
            .then(setData)
            .catch(() => setError("โหลดสินค้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"));
    }, [debouncedQ, category, page]);

    const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
    const chip = (active) =>
        `shrink-0 rounded-full px-5 py-2 text-sm font-medium transition ${active ? "bg-[#17372a] text-white" : "bg-white text-[#1a2b22]/70 border border-[#1a2b22]/10 hover:border-[#f26b1d]"}`;

    return (
        <main className="shop-root min-h-screen bg-[#f8f6f1] text-[#1a2b22]">
            <style>{css}</style>

            <section className="border-b border-[#1a2b22]/10 bg-white">
                <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
                    <h1 className="f-display text-4xl font-bold sm:text-5xl">เลือกซื้อสินค้า</h1>
                    <p className="mt-3 max-w-xl text-[#1a2b22]/65">ซาลาเปาและขนมจีบนึ่งสดใหม่ทุกวัน ส่งถึงบ้านคุณทั่วประเทศไทย</p>

                    <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center">
                        <div className="relative lg:w-80">
                            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={50} aria-label="ค้นหาสินค้า" placeholder="ค้นหาสินค้า"
                                className="h-12 w-full rounded-full border border-[#1a2b22]/15 bg-[#f8f6f1] pl-11 pr-4 text-sm outline-none focus:border-[#f26b1d] focus:ring-4 focus:ring-orange-100" />
                        </div>
                        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="หมวดหมู่">
                            <button onClick={() => { setCategory(""); setPage(1); }} className={chip(!category)}>ทั้งหมด</button>
                            {categories.map((c) => (
                                <button key={c.id} onClick={() => { setCategory(c.id); setPage(1); }} className={chip(category === c.id)}>{c.name}</button>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
                {error && <p className="rounded-2xl bg-red-50 p-5 text-center text-sm text-red-600" role="alert">{error}</p>}
                {!data && !error && <div className="flex justify-center py-24 text-[#1a2b22]/40"><Loader2 className="animate-spin" size={28} /></div>}

                {data && data.products.length === 0 && (
                    <div className="py-24 text-center">
                        <ShoppingBasket size={44} className="mx-auto text-[#c9a56b]" />
                        <p className="mt-4 text-lg font-semibold">ไม่พบสินค้า</p>
                        <p className="mt-1 text-sm text-[#1a2b22]/55">ลองเปลี่ยนคำค้นหาหรือหมวดหมู่</p>
                    </div>
                )}

                {data && data.products.length > 0 && (
                    <>
                        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {data.products.map((p, i) => (
                                <li key={p.id} className="pr-in" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                                    <button onClick={() => setSelected(p)} className="pr-card group block w-full overflow-hidden rounded-[1.5rem] border border-[#1a2b22]/10 bg-white text-left transition hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-200">
                                        <div className="relative aspect-[4/3] overflow-hidden">
                                            {p.primary_image ? <img src={p.primary_image} alt={p.name} loading="lazy" className="h-full w-full object-cover" /> : <Placeholder />}
                                            {!p.in_stock && <span className="absolute left-3 top-3 rounded-full bg-[#1a2b22]/85 px-3 py-1 text-xs font-medium text-white">หมดชั่วคราว</span>}
                                        </div>
                                        <div className="p-5">
                                            {p.category && <p className="text-xs font-semibold text-[#f26b1d]">{p.category.name}</p>}
                                            <h2 className="f-display mt-1 text-lg font-bold">{p.name}</h2>
                                            <p className="mt-3 text-xl font-bold text-[#17372a]">{baht(p.price)}</p>
                                        </div>
                                    </button>
                                </li>
                            ))}
                        </ul>

                        {pages > 1 && (
                            <div className="mt-10 flex items-center justify-center gap-3 text-sm">
                                <button onClick={() => setPage((n) => n - 1)} disabled={page <= 1} aria-label="หน้าก่อนหน้า" className="grid h-10 w-10 place-items-center rounded-full border border-[#1a2b22]/15 bg-white hover:border-[#f26b1d] disabled:opacity-40"><ChevronLeft size={18} /></button>
                                <span className="min-w-[80px] text-center">{page} / {pages}</span>
                                <button onClick={() => setPage((n) => n + 1)} disabled={page >= pages} aria-label="หน้าถัดไป" className="grid h-10 w-10 place-items-center rounded-full border border-[#1a2b22]/15 bg-white hover:border-[#f26b1d] disabled:opacity-40"><ChevronRight size={18} /></button>
                            </div>
                        )}
                    </>
                )}
            </section>

            {selected && <ProductDialog product={selected} onClose={closeDialog} />}
        </main>
    );
}