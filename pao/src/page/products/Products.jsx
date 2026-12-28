
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import {
    Search,
    X,
    PlayCircle,
    ShoppingBasket,
    ChevronLeft,
    ChevronRight,
    Loader2,
    Minus,
    Plus,
    Truck,
    Package,
    ArrowUpRight,
    Sparkles,
    Clock,
    ShieldCheck,
    ShoppingBag,
    ArrowDownWideNarrow,
} from "lucide-react";

import {
    productsAPI,
    categoriesAPI,
    addToCartAPI,
} from "../../api/shopApi";

import ShopShell, { notifyCartChanged } from "../../components/ShopShell";
import NoticeModal from "../../components/NoticeModal";
import { apiError } from "../../components/ConfirmFlow";

import Footer from "../../layout/Footer.jsx";
import { BRAND, wrap } from "../../constants/site.js";

const css = `
@keyframes food-enter {
    from {
        opacity: 0;
        transform: translateY(24px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

@keyframes food-float {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-8px); }
}

@keyframes food-pulse {
    0%, 100% { opacity: .5; }
    50% { opacity: 1; }
}

.food-enter {
    animation: food-enter .65s cubic-bezier(.16,1,.3,1) both;
}

.food-float {
    animation: food-float 5s ease-in-out infinite;
}

.food-card img {
    transition: transform .8s cubic-bezier(.2,.8,.2,1);
}

.food-card:hover img {
    transform: scale(1.07);
}

.food-card {
    transition:
        transform .35s ease,
        box-shadow .35s ease,
        border-color .35s ease;
}

.food-card:hover {
    transform: translateY(-7px);
    box-shadow: 0 24px 55px rgba(87, 51, 20, .10);
    border-color: rgba(242, 118, 43, .35);
}

.food-scroll::-webkit-scrollbar {
    display: none;
}

.food-scroll {
    scrollbar-width: none;
}

@media (prefers-reduced-motion: reduce) {
    .food-enter, .food-float {
        animation: none;
    }

    .food-card, .food-card img {
        transition: none;
    }
}
`;

const baht = (n) =>
    `฿${Number(n).toLocaleString("th-TH", {
        maximumFractionDigits: 2,
    })}`;

const MAX_QTY = 50;

const theme = {
    orange: "#F2762B",
    orangeDark: "#DE641F",
    cream: "#FFF9EF",
    creamDark: "#F5E8D3",
    brown: "#352719",
    muted: "#8B7966",
};

function Placeholder() {
    return (
        <div className="grid h-full w-full place-items-center bg-[#F5E8D3] text-[#D7A76E]">
            <ShoppingBasket size={46} strokeWidth={1.2} />
        </div>
    );
}

/* ================= PRODUCT DIALOG ================= */

function ProductDialog({ product, onClose, onAdd }) {
    const closeRef = useRef(null);

    const [active, setActive] = useState(product.primary_image);
    const [qty, setQty] = useState(1);
    const [adding, setAdding] = useState(false);

    useEffect(() => {
    closeRef.current?.focus();

    const prev = document.body.style.overflow;
    if (prev !== "hidden") {
        document.body.style.overflow = "hidden";
    }

    const onKey = (e) => {
        if (e.key === "Escape") onClose();
    };

    document.addEventListener("keydown", onKey);

    return () => {
        document.removeEventListener("keydown", onKey);
        if (prev === "hidden") {
            document.body.style.removeProperty("overflow");
        } else {
            document.body.style.overflow = prev;
        }
    };
}, [onClose]);

    const video =
        typeof product.video_url === "string" &&
        product.video_url.startsWith("https://")
            ? product.video_url
            : null;

    const add = async () => {
        if (adding) return;

        setAdding(true);

        try {
            await onAdd(product, qty);
        } finally {
            setAdding(false);
        }
    };

    return createPortal(
        <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-[#24170D]/65 backdrop-blur-md sm:items-center sm:p-5"
            onMouseDown={(e) =>
                e.target === e.currentTarget && onClose()
            }
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label={product.name}
                className="shop-root max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-t-[2rem] bg-[#FFF9EF] shadow-2xl sm:rounded-[2rem]"
            >
                <div className="grid sm:grid-cols-2">

                    {/* Product Image */}

                    <div className="bg-[#F5E8D3] p-4 sm:p-6">
                        <div className="relative aspect-square overflow-hidden rounded-[1.5rem] bg-[#FFF9EF]">

                            {active ? (
                                <img
                                    src={active}
                                    alt={product.name}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <Placeholder />
                            )}

                            <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-xs font-bold text-[#F2762B] shadow-sm backdrop-blur">
                                <Sparkles size={14} />
                                PREMIUM FOOD
                            </div>

                        </div>

                        {product.images.length > 1 && (
                            <ul className="food-scroll mt-4 flex gap-3 overflow-x-auto">
                                {product.images.map((im) => (
                                    <li key={im.id} className="shrink-0">
                                        <button
                                            onClick={() => setActive(im.url)}
                                            aria-label="ดูรูปนี้"
                                            className={`h-16 w-16 overflow-hidden rounded-xl border-2 transition ${
                                                active === im.url
                                                    ? "border-[#F2762B]"
                                                    : "border-transparent"
                                            }`}
                                        >
                                            <img
                                                src={im.url}
                                                alt=""
                                                loading="lazy"
                                                className="h-full w-full object-cover"
                                            />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    {/* Product Information */}

                    <div className="relative flex flex-col p-6 sm:p-9">

                        <button
                            ref={closeRef}
                            onClick={onClose}
                            aria-label="ปิด"
                            className="absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-full bg-[#F5E8D3] text-[#735A43] transition hover:bg-[#F2762B] hover:text-white"
                        >
                            <X size={18} />
                        </button>

                        <div className="mt-5">

                            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#FCE8D5] px-4 py-2 text-xs font-bold text-[#E36B26]">
                                <Sparkles size={14} />
                                สดใหม่ ใส่ใจทุกชิ้น
                            </div>

                            {product.category && (
                                <p className="text-sm font-bold text-[#F2762B]">
                                    {product.category.name}
                                </p>
                            )}

                            <h2 className="mt-2 pr-8 text-3xl font-extrabold leading-tight tracking-tight text-[#352719]">
                                {product.name}
                            </h2>

                            <p className="mt-4 text-3xl font-extrabold text-[#F2762B]">
                                {baht(product.price)}
                            </p>

                            <div className="my-6 h-px bg-[#EADBC7]" />

                            {product.description && (
                                <p className="whitespace-pre-line text-sm leading-8 text-[#806C58]">
                                    {product.description}
                                </p>
                            )}

                            {video && (
                                <a
                                    href={video}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#F5E8D3] px-5 py-3 text-sm font-bold text-[#9C572D] transition hover:bg-[#FCE0C7]"
                                >
                                    <PlayCircle size={18} />
                                    ดูวิดีโอสินค้า
                                    <ArrowUpRight size={15} />
                                </a>
                            )}

                        </div>

                        <div className="mt-auto pt-8">

                            {product.in_stock ? (
                                <div className="space-y-4">

                                    <p className="text-sm font-bold text-[#735A43]">
                                        จำนวนสินค้า
                                    </p>

                                    <div className="flex items-center gap-3">

                                        <div className="flex h-12 items-center rounded-full border border-[#E5D5C0] bg-white">
                                            <button
                                                disabled={qty <= 1}
                                                onClick={() =>
                                                    setQty((n) => n - 1)
                                                }
                                                aria-label="ลดจำนวน"
                                                className="grid h-11 w-11 place-items-center rounded-full text-[#735A43] hover:bg-[#FFF0E2] disabled:opacity-30"
                                            >
                                                <Minus size={16} />
                                            </button>

                                            <span
                                                className="min-w-[36px] text-center font-bold text-[#352719]"
                                                aria-live="polite"
                                            >
                                                {qty}
                                            </span>

                                            <button
                                                disabled={qty >= MAX_QTY}
                                                onClick={() =>
                                                    setQty((n) => n + 1)
                                                }
                                                aria-label="เพิ่มจำนวน"
                                                className="grid h-11 w-11 place-items-center rounded-full text-[#F2762B] hover:bg-[#FFF0E2] disabled:opacity-30"
                                            >
                                                <Plus size={16} />
                                            </button>
                                        </div>

                                        <button
                                            onClick={add}
                                            disabled={adding}
                                            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#F2762B] text-sm font-bold text-white shadow-lg shadow-orange-200/60 transition hover:bg-[#DE641F] disabled:opacity-60"
                                        >
                                            <ShoppingBag size={18} />
                                            {adding
                                                ? "กำลังเพิ่ม..."
                                                : "เพิ่มลงตะกร้า"}
                                        </button>

                                    </div>

                                    <p className="text-center text-xs text-[#A18C76]">
                                        สั่งง่าย ส่งถึงบ้านทั่วประเทศไทย
                                    </p>

                                </div>
                            ) : (
                                <p className="rounded-xl bg-red-50 px-4 py-3 text-center text-sm font-medium text-red-600">
                                    สินค้าหมดชั่วคราว
                                </p>
                            )}

                        </div>
                    </div>

                </div>
            </div>
        </div>,
        document.body
    );
}

/* ================= PRODUCTS PAGE ================= */

export default function Products() {

    const navigate = useNavigate();
    const location = useLocation();

    const [categories, setCategories] = useState([]);
    const [category, setCategory] = useState("");
    const [sortBy, setSortBy] = useState("newest");
    const [q, setQ] = useState("");
    const [debouncedQ, setDebouncedQ] = useState("");

    const [page, setPage] = useState(1);
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [selected, setSelected] = useState(null);
    const [notice, setNotice] = useState(null);

    const closeDialog = useCallback(
        () => setSelected(null),
        []
    );

    /* Load Categories */

    useEffect(() => {
        categoriesAPI()
            .then((d) => setCategories(d.categories))
            .catch(() => {});
    }, []);

    /* Search Debounce */

    useEffect(() => {
        const t = setTimeout(() => {
            setDebouncedQ(q);
            setPage(1);
        }, 400);

        return () => clearTimeout(t);
    }, [q]);

    /* Load Products */

    useEffect(() => {
        setError("");
        setData(null);

        productsAPI({
            q: debouncedQ || undefined,
            category: category || undefined,
            sortBy,
            page,
            pageSize: 12,
        })
            .then(setData)
            .catch(() =>
                setError("โหลดสินค้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง")
            );

    }, [debouncedQ, category, sortBy, page]);

    /* Login */

    const goLogin = () => {
        setSelected(null);

        navigate("/login", {
            state: { from: location },
        });
    };

    /* Add To Cart */

    const addToCart = async (product, qty) => {

        let loggedIn = false;

        try {
            loggedIn = !!localStorage.getItem("user");
        } catch {}

        if (!loggedIn) {
            return setNotice({ kind: "login" });
        }

        try {

            await addToCartAPI(product.id, qty);

            notifyCartChanged();

            setSelected(null);

            setNotice({
                kind: "added",
                name: product.name,
                qty,
            });

        } catch (e) {

            if (e?.response?.status === 401) {
                return goLogin();
            }

            setNotice({
                kind: "error",
                message: apiError(e),
            });
        }
    };

    const pages = data
        ? Math.max(1, Math.ceil(data.total / data.pageSize))
        : 1;

    const chip = (active) =>
        `shrink-0 rounded-full px-5 py-3 text-sm font-bold transition-all duration-300 ${
            active
                ? "bg-[#F2762B] text-white shadow-lg shadow-orange-200/70"
                : "border border-[#E9DCCB] bg-white text-[#806C58] hover:border-[#F2762B] hover:text-[#F2762B]"
        }`;

    return (
        <ShopShell>

            <style>{css}</style>

            {/* ================= HERO ================= */}

            <section className="relative overflow-hidden bg-[#FFF9EF]">

                {/* Decorative Background */}

                <div className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-[#F2762B]/10 blur-3xl" />

                <div className="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-[#E9BD83]/20 blur-3xl" />

                <div className="relative mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20">

                    <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_.85fr]">

                        <div className="food-enter">

                            <div className="inline-flex items-center gap-2 rounded-full border border-[#F2762B]/20 bg-white px-4 py-2 text-xs font-bold tracking-wider text-[#E56A28] shadow-sm">
                                <Sparkles size={15} />
                                FRESH FOOD · PREMIUM DELIVERY
                            </div>

                            <h1 className="mt-7 text-4xl font-black leading-[1.2] tracking-tight text-[#352719] sm:text-5xl lg:text-6xl">

                                ความอร่อย

                                <span className="block text-[#F2762B]">
                                    ส่งตรงถึงบ้าน
                                </span>

                            </h1>

                            <p className="mt-6 max-w-xl text-base leading-8 text-[#8B7966] sm:text-lg">
                                ซาลาเปาและขนมจีบคุณภาพดี
                                คัดสรรวัตถุดิบอย่างพิถีพิถัน
                                นึ่งสดใหม่ พร้อมจัดส่งความอร่อยถึงมือคุณทั่วประเทศไทย
                            </p>

                            <div className="mt-8 flex flex-wrap gap-3">

                                <div className="flex items-center gap-3 rounded-2xl border border-[#EBDDCA] bg-white px-5 py-4 shadow-sm">

                                    <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#FFF0E2] text-[#F2762B]">
                                        <Truck size={21} />
                                    </div>

                                    <div>
                                        <p className="text-sm font-bold text-[#352719]">
                                            จัดส่งทั่วไทย
                                        </p>
                                        <p className="text-xs text-[#A18C76]">
                                            ส่งถึงหน้าบ้าน
                                        </p>
                                    </div>

                                </div>

                                <div className="flex items-center gap-3 rounded-2xl border border-[#EBDDCA] bg-white px-5 py-4 shadow-sm">

                                    <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#FFF0E2] text-[#F2762B]">
                                        <Clock size={21} />
                                    </div>

                                    <div>
                                        <p className="text-sm font-bold text-[#352719]">
                                            สดใหม่ทุกวัน
                                        </p>
                                        <p className="text-xs text-[#A18C76]">
                                            ใส่ใจทุกออเดอร์
                                        </p>
                                    </div>

                                </div>

                            </div>

                        </div>

                        {/* Hero Illustration */}

                        <div className="relative mx-auto w-full max-w-lg food-enter">

                            <div className="absolute inset-8 rounded-full bg-[#F2762B]/10 blur-3xl" />

                            <div className="food-float relative">

                                <div className="relative overflow-hidden rounded-[2.5rem] border-[8px] border-white bg-[#F5E8D3] shadow-2xl shadow-[#7A4A23]/15">

                                    <img
                                        src="https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=1000&q=85"
                                        alt="อาหารนึ่งสดใหม่"
                                        className="aspect-[5/4] w-full object-cover"
                                    />

                                    <div className="absolute inset-0 bg-gradient-to-t from-[#352719]/65 via-transparent to-transparent" />

                                    <div className="absolute bottom-0 left-0 right-0 p-6 text-white">

                                        <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-[#F2762B] px-3 py-1.5 text-xs font-bold">
                                            <Sparkles size={13} />
                                            FRESH & DELICIOUS
                                        </div>

                                        <h3 className="text-2xl font-black">
                                            อร่อยทุกคำ
                                        </h3>

                                        <p className="mt-1 text-sm text-white/80">
                                            ความสุขที่ส่งถึงบ้านคุณ
                                        </p>

                                    </div>

                                </div>

                                <div className="absolute -bottom-5 -left-5 rounded-2xl border border-[#F0DFC9] bg-white p-4 shadow-xl">

                                    <div className="flex items-center gap-3">
                                        <div className="grid h-11 w-11 place-items-center rounded-xl bg-[#FFF0E2] text-[#F2762B]">
                                            <Package size={23} />
                                        </div>

                                        <div>
                                            <p className="text-sm font-extrabold text-[#352719]">
                                                Carefully Packed
                                            </p>
                                            <p className="text-xs text-[#A18C76]">
                                                พร้อมจัดส่งทุกออเดอร์
                                            </p>
                                        </div>
                                    </div>

                                </div>

                                <div className="absolute -right-3 -top-5 grid h-20 w-20 place-items-center rounded-full border-4 border-white bg-[#F2762B] text-center text-white shadow-xl">
                                    <div>
                                        <Sparkles size={19} className="mx-auto" />
                                        <p className="mt-1 text-[10px] font-black">
                                            PREMIUM
                                        </p>
                                    </div>
                                </div>

                            </div>

                        </div>

                    </div>

                </div>

                <div className="h-1.5 bg-gradient-to-r from-[#F5E8D3] via-[#F2762B] to-[#F5E8D3]" />

            </section>

            {/* ================= PRODUCT SECTION ================= */}

            <section className="min-h-[600px] bg-[#FFFDF9]">

                <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20">

                    {/* Section Heading */}

                    <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">

                        <div>

                            <div className="mb-4 flex items-center gap-2 text-sm font-bold text-[#F2762B]">
                                <span className="h-1 w-8 rounded-full bg-[#F2762B]" />
                                OUR PRODUCTS
                            </div>

                            <h2 className="text-3xl font-black tracking-tight text-[#352719] sm:text-4xl">
                                เลือกความอร่อย
                                <span className="text-[#F2762B]"> ของคุณ</span>
                            </h2>

                            <p className="mt-3 text-sm leading-7 text-[#9A8772] sm:text-base">
                                คัดสรรเมนูคุณภาพ พร้อมส่งตรงถึงบ้านคุณ
                            </p>

                        </div>

                        <div className="flex items-center gap-3 rounded-2xl bg-[#FFF3E5] px-5 py-4">

                            <ShieldCheck className="text-[#F2762B]" size={24} />

                            <div>
                                <p className="text-sm font-bold text-[#62452C]">
                                    Quality Guaranteed
                                </p>
                                <p className="text-xs text-[#A18C76]">
                                    ใส่ใจคุณภาพทุกขั้นตอน
                                </p>
                            </div>

                        </div>

                    </div>

                    {/* ================= SEARCH / SORT / CATEGORIES ================= */}

                    <div className="mt-10 rounded-[1.75rem] border border-[#F0E4D4] bg-[#FFF9EF] p-4 shadow-sm sm:p-6">

                        {/* Search + Sort */}
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">

                            {/* Search */}
                            <div className="relative w-full flex-1">
                                <Search
                                    size={19}
                                    className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-[#C0A88F]"
                                />

                                <input
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    maxLength={50}
                                    aria-label="ค้นหาสินค้า"
                                    placeholder="ค้นหาซาลาเปา ขนมจีบ..."
                                    className="h-13 w-full rounded-full border border-[#EBDDCA] bg-white py-4 pl-12 pr-5 text-sm text-[#352719] outline-none transition placeholder:text-[#B7A38E] focus:border-[#F2762B] focus:ring-4 focus:ring-orange-100"
                                />
                            </div>

                            {/* Sort By */}
                            <div className="relative w-full shrink-0 lg:w-[270px]">
                                <ArrowDownWideNarrow
                                    size={19}
                                    className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-[#F2762B]"
                                />

                                <select
                                    value={sortBy}
                                    onChange={(e) => {
                                        setSortBy(e.target.value);
                                        setPage(1);
                                    }}
                                    aria-label="เรียงลำดับสินค้า"
                                    className="h-13 w-full cursor-pointer appearance-none rounded-full border border-[#EBDDCA] bg-white py-4 pl-12 pr-11 text-sm font-bold text-[#62452C] outline-none transition hover:border-[#F2762B] focus:border-[#F2762B] focus:ring-4 focus:ring-orange-100"
                                >
                                    <option value="newest">สินค้าใหม่ไปเก่า</option>
                                    <option value="price_asc">ราคาต่ำไปสูง</option>
                                    <option value="price_desc">ราคาสูงไปต่ำ</option>
                                </select>

                                <ChevronRight
                                    size={17}
                                    className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 rotate-90 text-[#A18C76]"
                                />
                            </div>

                        </div>

                        <div className="my-5 h-px bg-[#EBDDCA]" />

                        {/* Categories */}
                        <div>
                            <div className="mb-3 flex items-center justify-between">
                                <p className="text-xs font-extrabold tracking-wide text-[#8B7966]">
                                    เลือกหมวดหมู่สินค้า
                                </p>
                                <span className="text-[11px] font-medium text-[#B7A38E]">
                                    CATEGORIES
                                </span>
                            </div>

                            <div
                                className="food-scroll flex gap-2 overflow-x-auto pb-1"
                                role="group"
                                aria-label="หมวดหมู่สินค้า"
                            >
                                <button
                                    onClick={() => {
                                        setCategory("");
                                        setPage(1);
                                    }}
                                    className={chip(!category)}
                                >
                                    ทั้งหมด
                                </button>

                                {categories.map((c) => (
                                    <button
                                        key={c.id}
                                        onClick={() => {
                                            setCategory(c.id);
                                            setPage(1);
                                        }}
                                        className={chip(category === c.id)}
                                    >
                                        {c.name}
                                    </button>
                                ))}
                            </div>
                        </div>

                    </div>

                    {/* Product Results */}

                    <div className="mb-7 mt-12 flex items-center justify-between">

                        <div>
                            <h3 className="text-xl font-extrabold text-[#352719]">
                                สินค้าของเรา
                            </h3>

                            <p className="mt-1 text-sm text-[#A18C76]">
                                {data
                                    ? `พบสินค้าทั้งหมด ${data.total} รายการ`
                                    : "กำลังโหลดรายการสินค้า..."}
                            </p>
                        </div>

                        <div className="hidden items-center gap-2 rounded-full bg-[#FFF3E5] px-4 py-2 text-xs font-bold text-[#C76A30] sm:flex">
                            <ShoppingBasket size={15} />
                            FOOD COLLECTION
                        </div>

                    </div>

                    {/* Error */}

                    {error && (
                        <div className="rounded-2xl bg-red-50 p-6 text-center text-sm text-red-600" role="alert">
                            {error}
                        </div>
                    )}

                    {/* Loading */}

                    {!data && !error && (
                        <div className="flex flex-col items-center justify-center py-28 text-[#C7A98B]">
                            <Loader2 className="animate-spin" size={35} />
                            <p className="mt-4 text-sm font-medium">
                                กำลังเตรียมความอร่อย...
                            </p>
                        </div>
                    )}

                    {/* Empty */}

                    {data && data.products.length === 0 && (
                        <div className="rounded-[2rem] border border-dashed border-[#E5D5C0] bg-[#FFF9EF] py-24 text-center">

                            <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-[#F5E8D3] text-[#D7A76E]">
                                <ShoppingBasket size={35} />
                            </div>

                            <p className="mt-5 text-xl font-extrabold text-[#352719]">
                                ไม่พบสินค้า
                            </p>

                            <p className="mt-2 text-sm text-[#A18C76]">
                                ลองเปลี่ยนคำค้นหาหรือหมวดหมู่สินค้า
                            </p>

                            <button
                                onClick={() => {
                                    setQ("");
                                    setCategory("");
                                    setSortBy("newest");
                                }}
                                className="mt-6 rounded-full bg-[#F2762B] px-7 py-3 text-sm font-bold text-white transition hover:bg-[#DE641F]"
                            >
                                ดูสินค้าทั้งหมด
                            </button>

                        </div>
                    )}

                    {/* Product Grid */}

                    {data && data.products.length > 0 && (
                        <>

                            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

                                {data.products.map((p, i) => (
                                    <li
                                        key={p.id}
                                        className="food-enter"
                                        style={{
                                            animationDelay: `${Math.min(i, 8) * 55}ms`,
                                        }}
                                    >

                                        <button
                                            onClick={() => setSelected(p)}
                                            className="food-card group block w-full overflow-hidden rounded-[1.65rem] border border-[#F0E4D4] bg-white text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-200"
                                        >

                                            {/* Image */}

                                            <div className="relative aspect-[4/3] overflow-hidden bg-[#F5E8D3]">

                                                {p.primary_image ? (
                                                    <img
                                                        src={p.primary_image}
                                                        alt={p.name}
                                                        loading="lazy"
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <Placeholder />
                                                )}

                                                <div className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-extrabold tracking-wider text-[#F2762B] shadow-sm backdrop-blur">
                                                    FRESH FOOD
                                                </div>

                                                {!p.in_stock && (
                                                    <div className="absolute inset-0 grid place-items-center bg-[#352719]/45">
                                                        <span className="rounded-full bg-white px-5 py-2 text-xs font-bold text-[#A34A32]">
                                                            หมดชั่วคราว
                                                        </span>
                                                    </div>
                                                )}

                                                <div className="absolute bottom-3 right-3 grid h-10 w-10 translate-y-3 place-items-center rounded-full bg-white text-[#F2762B] opacity-0 shadow-lg transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                                                    <ArrowUpRight size={20} />
                                                </div>

                                            </div>

                                            {/* Information */}

                                            <div className="p-5">

                                                {p.category && (
                                                    <p className="text-xs font-bold tracking-wide text-[#F2762B]">
                                                        {p.category.name}
                                                    </p>
                                                )}

                                                <h3 className="mt-2 line-clamp-2 min-h-[3.5rem] text-lg font-extrabold leading-7 text-[#352719]">
                                                    {p.name}
                                                </h3>

                                                <div className="mt-4 flex items-center justify-between border-t border-[#F0E4D4] pt-4">

                                                    <div>
                                                        <p className="text-[11px] font-medium text-[#A18C76]">
                                                            ราคาเริ่มต้น
                                                        </p>

                                                        <p className="mt-1 text-xl font-black text-[#F2762B]">
                                                            {baht(p.price)}
                                                        </p>
                                                    </div>

                                                    <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#FFF0E2] text-[#F2762B] transition group-hover:bg-[#F2762B] group-hover:text-white">
                                                        <Plus size={20} />
                                                    </div>

                                                </div>

                                            </div>

                                        </button>

                                    </li>
                                ))}

                            </ul>

                            {/* Pagination */}

                            {pages > 1 && (
                                <div className="mt-14 flex items-center justify-center gap-4">

                                    <button
                                        onClick={() => setPage((n) => n - 1)}
                                        disabled={page <= 1}
                                        aria-label="หน้าก่อนหน้า"
                                        className="grid h-11 w-11 place-items-center rounded-full border border-[#E9DCCB] bg-white text-[#735A43] transition hover:border-[#F2762B] hover:text-[#F2762B] disabled:opacity-30"
                                    >
                                        <ChevronLeft size={20} />
                                    </button>

                                    <div className="rounded-full bg-[#FFF3E5] px-6 py-3 text-sm font-bold text-[#735A43]">
                                        หน้า <span className="text-[#F2762B]">{page}</span> / {pages}
                                    </div>

                                    <button
                                        onClick={() => setPage((n) => n + 1)}
                                        disabled={page >= pages}
                                        aria-label="หน้าถัดไป"
                                        className="grid h-11 w-11 place-items-center rounded-full border border-[#E9DCCB] bg-white text-[#735A43] transition hover:border-[#F2762B] hover:text-[#F2762B] disabled:opacity-30"
                                    >
                                        <ChevronRight size={20} />
                                    </button>

                                </div>
                            )}

                        </>
                    )}

                </div>

            </section>

           <Footer brand={BRAND} wrap={wrap} />

          

            {/* ================= MODALS ================= */}

            {selected && (
                <ProductDialog
                    product={selected}
                    onClose={closeDialog}
                    onAdd={addToCart}
                />
            )}

            {notice?.kind === "added" && (
                <NoticeModal
                    type="success"
                    title="เพิ่มลงตะกร้าแล้ว"
                    message={`${notice.name} × ${notice.qty}`}
                    confirmLabel="ไปที่ตะกร้า"
                    cancelLabel="เลือกซื้อต่อ"
                    onConfirm={() => {
                        setNotice(null);
                        navigate("/cart");
                    }}
                    onCancel={() => setNotice(null)}
                />
            )}

            {notice?.kind === "login" && (
                <NoticeModal
                    type="info"
                    title="กรุณาเข้าสู่ระบบก่อน"
                    message="เข้าสู่ระบบเพื่อเพิ่มสินค้าลงตะกร้าและสั่งซื้อ"
                    confirmLabel="เข้าสู่ระบบ"
                    cancelLabel="ไว้ทีหลัง"
                    onConfirm={() => {
                        setNotice(null);
                        goLogin();
                    }}
                    onCancel={() => setNotice(null)}
                />
            )}

            {notice?.kind === "error" && (
                <NoticeModal
                    type="error"
                    title="เพิ่มลงตะกร้าไม่สำเร็จ"
                    message={notice.message}
                    confirmLabel="ตกลง"
                    onConfirm={() => setNotice(null)}
                />
            )}

        </ShopShell>
    );
}
