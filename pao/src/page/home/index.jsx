import { useEffect } from "react";
import {
    ArrowRight, ArrowUpRight, Leaf, Flame, ShieldCheck, Truck, Package,
    ShoppingBasket, ClipboardList, MapPin,
} from "lucide-react";

const BRAND = "PAO EXPRESS"; // เปลี่ยนชื่อแบรนด์ที่เดียว

const IMG = {
    bun: "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=1200&q=85",
    shumai: "https://images.unsplash.com/photo-1496116218417-1a781b1c416c?w=1000&q=85",
    craft: "https://images.unsplash.com/photo-1547592180-85f173990554?w=1100&q=85",
    truck: "https://images.unsplash.com/photo-1580674285054-bed31e145f59?w=1100&q=85",
};

const promises = [
    { icon: Leaf, title: "คัดวัตถุดิบเอง", text: "เลือกหมู แป้ง และไส้ที่ผ่านการตรวจ ก่อนเข้าครัวทุกครั้ง" },
    { icon: Flame, title: "นึ่งใหม่ทุกวัน", text: "ผลิตเป็นรอบ ไม่ค้างสต็อก" },
    { icon: ShieldCheck, title: "ตรวจก่อนแพ็ก", text: "ดูรูปทรง ความสุก และไส้ทีละชุด" },
    { icon: Truck, title: "ส่งทั่วไทย", text: "บรรจุภัณฑ์เหมาะกับอาหารนึ่ง" },
];

const products = [
    {
        name: "ซาลาเปาหมูสับ", tag: "ขายดีที่สุด", image: IMG.bun,
        text: "แป้งนุ่มละมุน ไส้หมูสับปรุงรสกลมกล่อม แน่นทุกคำ ฉีกออกมาแล้วยังมีไอร้อน",
        chips: ["แป้งนุ่ม", "ไส้แน่น", "รสกลมกล่อม"],
    },
    {
        name: "ขนมจีบหมู", tag: "ยอดนิยม", image: IMG.shumai,
        text: "เนื้อแน่นเต็มคำ ห่อด้วยแป้งบางพอดี",
        chips: ["เนื้อแน่น", "แป้งบาง"],
    },
    {
        name: "ซาลาเปาครีม", tag: "เมนูเด่น", image: IMG.bun,
        text: "แป้งนุ่มฟู ไส้ครีมเนียนหอม หวานกำลังดี",
        chips: ["ครีมเนียน", "หอมละมุน"],
    },
];

const steps = [
    { icon: ShoppingBasket, title: "เลือกสินค้า", text: "เลือกซาลาเปาและขนมจีบ ดูราคาและรายละเอียดได้ทันที" },
    { icon: ClipboardList, title: "ยืนยันคำสั่งซื้อ", text: "กรอกที่อยู่จัดส่ง ทีมงานตรวจรายการให้ถูกต้อง" },
    { icon: Package, title: "นึ่งและแพ็ก", text: "เตรียมสินค้าและบรรจุอย่างเหมาะสมก่อนส่งมอบขนส่ง" },
    { icon: MapPin, title: "ส่งถึงมือคุณ", text: "ติดตามสถานะพัสดุได้จนถึงปลายทาง" },
];

const css = `
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@300;400;500;600&family=Prompt:wght@500;600;700;800&display=swap');
.home-root{font-family:'IBM Plex Sans Thai',system-ui,sans-serif}
.f-display{font-family:'Prompt','IBM Plex Sans Thai',sans-serif;letter-spacing:-.02em}
html{scroll-behavior:smooth}

/* จังหวะเปิดหน้า: ไอน้ำลอยขึ้นจากซาลาเปา (จุดเด่นเดียวของหน้า) */
@keyframes steam{0%{opacity:0;transform:translateY(18px) scaleY(.8)}30%{opacity:.85}100%{opacity:0;transform:translateY(-46px) scaleY(1.15)}}
.steam{animation:steam 3.6s ease-in-out infinite}
.steam:nth-child(2){animation-delay:1.1s}
.steam:nth-child(3){animation-delay:2.2s}
@keyframes spin-slow{to{transform:rotate(360deg)}}
.spin-slow{animation:spin-slow 40s linear infinite}
@keyframes rise{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
.rise{animation:rise .9s cubic-bezier(.16,1,.3,1) both}
.rise-2{animation-delay:.15s}.rise-3{animation-delay:.3s}

/* ส่วนอื่นเลื่อนเข้าแบบสุภาพ ครั้งเดียวต่อบล็อก */
.reveal{opacity:0;transform:translateY(22px);transition:opacity .7s ease,transform .7s cubic-bezier(.16,1,.3,1)}
.reveal.on{opacity:1;transform:none}

.weave{background:repeating-linear-gradient(45deg,#c9a56b 0 3px,#b98f52 3px 6px),#b98f52}
.zoom img{transition:transform 1s cubic-bezier(.2,.8,.2,1)}
.zoom:hover img{transform:scale(1.05)}

@media (prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
  .steam,.spin-slow,.rise{animation:none}
  .reveal{opacity:1;transform:none;transition:none}
  .zoom img{transition:none}
}
`;

const Home = () => {
    useEffect(() => {
        const els = document.querySelectorAll(".reveal");
        const io = new IntersectionObserver(
            (entries) =>
                entries.forEach((e) => {
                    if (e.isIntersecting) {
                        e.target.classList.add("on");
                        io.unobserve(e.target); // เล่นครั้งเดียว ไม่กะพริบตอนเลื่อนกลับ
                    }
                }),
            { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
        );
        els.forEach((el) => io.observe(el));
        return () => io.disconnect();
    }, []);

    const wrap = "max-w-7xl mx-auto px-5 sm:px-8";

    return (
        <main className="home-root overflow-hidden bg-[#f8f6f1] text-[#1a2b22]">
            <style>{css}</style>

            {/* ================= HERO ================= */}
            <section className="relative">
                <div className={`${wrap} grid lg:grid-cols-[1.05fr_.95fr] gap-10 lg:gap-6 items-center pt-14 pb-20 sm:pt-20 lg:pt-24 lg:pb-28`}>
                    <div className="relative z-10">
                        <p className="rise inline-flex items-center gap-2 rounded-full border border-[#1a2b22]/15 px-4 py-1.5 text-sm text-[#1a2b22]/70">
                            <span className="w-2 h-2 rounded-full bg-[#f26b1d] animate-pulse" />
                            นึ่งสดใหม่ทุกวัน ส่งทั่วประเทศไทย
                        </p>

                        <h1 className="f-display rise rise-2 mt-6 text-[2.6rem] sm:text-6xl xl:text-[5.2rem] font-bold leading-[1.15]">
                            ซาลาเปานุ่ม ๆ
                            <br />
                            ส่งถึงบ้านคุณ
                            <br />
                            ทั่วประเทศไทย
                        </h1>

                        <p className="rise rise-3 mt-7 max-w-lg text-base sm:text-lg leading-8 text-[#1a2b22]/70">
                            ซาลาเปาและขนมจีบจากครัวที่ใส่ใจตั้งแต่วัตถุดิบจนถึงกล่องสุดท้าย
                            สั่งวันนี้ แล้วรอรับความอร่อยหน้าบ้าน
                        </p>

                        <div className="rise rise-3 mt-9 flex flex-wrap items-center gap-4">
                            <a
                                href="/products"
                                className="group inline-flex items-center gap-3 rounded-full bg-[#f26b1d] pl-7 pr-3 py-3 font-semibold text-white shadow-[0_12px_30px_-10px_rgba(242,107,29,.7)] transition hover:bg-[#e05a0e] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-300"
                            >
                                เลือกซื้อสินค้า
                                <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-[#f26b1d] transition group-hover:translate-x-1">
                                    <ArrowRight size={18} />
                                </span>
                            </a>
                            <a href="#about" className="font-semibold underline decoration-[#f26b1d] decoration-2 underline-offset-8 hover:text-[#f26b1d] transition">
                                ดูว่าเราทำอย่างไร
                            </a>
                        </div>
                    </div>

                    {/* ฝาซึ้งนึ่ง: ภาพกลม + ขอบไม้ไผ่ + ไอน้ำ */}
                    <div className="relative mx-auto w-full max-w-[540px] pt-14">
                        <div className="absolute left-1/2 top-0 -translate-x-1/2 flex gap-6" aria-hidden="true">
                            {[0, 1, 2].map((i) => (
                                <svg key={i} className="steam" width="26" height="70" viewBox="0 0 26 70" fill="none" stroke="#1a2b22" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round">
                                    <path d="M13 66c-9-10 9-18 0-28s9-18 0-28" />
                                </svg>
                            ))}
                        </div>

                        <div className="relative aspect-square rounded-full weave p-[7%] shadow-[0_40px_80px_-30px_rgba(26,43,34,.55)]">
                            <div className="relative h-full w-full overflow-hidden rounded-full border-[10px] border-[#f8f6f1]">
                                <img src={IMG.bun} alt="ซาลาเปานึ่งร้อน ๆ" className="h-full w-full object-cover" />
                            </div>
                        </div>

                        <svg viewBox="0 0 200 200" className="spin-slow absolute -right-2 bottom-2 h-32 w-32 sm:h-40 sm:w-40 text-[#1a2b22]" aria-hidden="true">
                            <circle cx="100" cy="100" r="98" fill="#f8f6f1" />
                            <defs>
                                <path id="ring" d="M100,100 m-72,0 a72,72 0 1,1 144,0 a72,72 0 1,1 -144,0" />
                            </defs>
                            <text fontSize="13" fontWeight="600" letterSpacing="3.2" fill="currentColor">
                                <textPath href="#ring">FRESHLY STEAMED ✦ DELIVERED NATIONWIDE ✦</textPath>
                            </text>
                            <circle cx="100" cy="100" r="30" fill="#f26b1d" />
                            <path d="M88 100h24m-8-8 8 8-8 8" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                        </svg>
                    </div>
                </div>
            </section>

            {/* ================= PROMISES ================= */}
            <section className="border-y border-[#1a2b22]/10 bg-white">
                <div className={`${wrap} grid sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-[#1a2b22]/10`}>
                    {promises.map(({ icon: Icon, title, text }) => (
                        <div key={title} className="reveal flex items-start gap-4 py-7 lg:px-7 first:lg:pl-0 last:lg:pr-0">
                            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#f26b1d]/10 text-[#f26b1d]">
                                <Icon size={20} />
                            </span>
                            <div>
                                <h3 className="font-semibold">{title}</h3>
                                <p className="mt-1 text-sm leading-6 text-[#1a2b22]/60">{text}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* ================= PRODUCTS ================= */}
            <section id="products" className="py-20 sm:py-28">
                <div className={wrap}>
                    <div className="reveal flex flex-wrap items-end justify-between gap-6 mb-12">
                        <h2 className="f-display max-w-xl text-3xl sm:text-5xl font-bold leading-[1.2]">
                            ของอร่อยที่เรา
                            <br />
                            ตั้งใจทำทุกรอบ
                        </h2>
                        <a href="/products" className="inline-flex items-center gap-2 font-semibold hover:text-[#f26b1d] transition">
                            ดูสินค้าทั้งหมด <ArrowUpRight size={18} />
                        </a>
                    </div>

                    <div className="grid lg:grid-cols-12 gap-6">
                        {/* สินค้าเด่น: ใหญ่ที่สุด */}
                        <article className="reveal zoom lg:col-span-7 relative overflow-hidden rounded-[2rem] bg-[#1a2b22] min-h-[460px] lg:min-h-[600px] flex items-end">
                            <img src={products[0].image} alt={products[0].name} loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-90" />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#0f1c15] via-[#0f1c15]/40 to-transparent" />
                            <div className="relative p-7 sm:p-10 text-white">
                                <span className="inline-block rounded-full bg-[#f26b1d] px-4 py-1.5 text-sm font-semibold">{products[0].tag}</span>
                                <h3 className="f-display mt-4 text-3xl sm:text-5xl font-bold">{products[0].name}</h3>
                                <p className="mt-3 max-w-md leading-7 text-white/80">{products[0].text}</p>
                                <div className="mt-5 flex flex-wrap gap-2">
                                    {products[0].chips.map((c) => (
                                        <span key={c} className="rounded-full border border-white/30 px-3.5 py-1 text-sm text-white/90">{c}</span>
                                    ))}
                                </div>
                            </div>
                        </article>

                        {/* สินค้ารอง: การ์ดแนวนอน ขนาดเล็กกว่า */}
                        <div className="lg:col-span-5 grid gap-6">
                            {products.slice(1).map((p) => (
                                <article key={p.name} className="reveal zoom group grid grid-cols-[.9fr_1.1fr] overflow-hidden rounded-[1.75rem] bg-white border border-[#1a2b22]/10 hover:border-[#f26b1d]/50 transition-colors">
                                    <div className="relative min-h-[220px] overflow-hidden">
                                        <img src={p.image} alt={p.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                                    </div>
                                    <div className="flex flex-col justify-center p-6">
                                        <span className="text-sm font-semibold text-[#f26b1d]">{p.tag}</span>
                                        <h3 className="f-display mt-1 text-2xl font-bold">{p.name}</h3>
                                        <p className="mt-2 text-sm leading-6 text-[#1a2b22]/65">{p.text}</p>
                                        <div className="mt-4 flex flex-wrap gap-2">
                                            {p.chips.map((c) => (
                                                <span key={c} className="rounded-full bg-[#f8f6f1] px-3 py-1 text-xs text-[#1a2b22]/70">{c}</span>
                                            ))}
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* ================= ABOUT ================= */}
            <section id="about" className="bg-[#17372a] text-white py-20 sm:py-28">
                <div className={`${wrap} grid lg:grid-cols-2 gap-12 lg:gap-20 items-center`}>
                    <div className="reveal relative">
                        <img src={IMG.craft} alt="เตรียมวัตถุดิบในครัว" loading="lazy" className="h-[380px] sm:h-[520px] w-full rounded-[2rem] object-cover" />
                        <div className="absolute -bottom-6 right-4 sm:-right-6 max-w-[240px] rounded-2xl bg-[#f8f6f1] p-5 text-[#1a2b22] shadow-2xl">
                            <p className="f-display text-lg font-bold">ทุกกล่องผ่านการตรวจ</p>
                            <p className="mt-1 text-sm leading-6 text-[#1a2b22]/65">ก่อนส่งมอบให้ขนส่งทุกครั้ง</p>
                        </div>
                    </div>

                    <div className="reveal">
                        <h2 className="f-display text-3xl sm:text-5xl font-bold leading-[1.2]">
                            มากกว่าอาหาร
                            <br />
                            คือความใส่ใจในทุกกล่อง
                        </h2>
                        <p className="mt-7 max-w-xl text-base sm:text-lg leading-8 text-white/75">
                            เราทำซาลาเปาและขนมจีบด้วยขั้นตอนที่ชัดเจน ตั้งแต่เตรียมวัตถุดิบ นึ่ง ตรวจคุณภาพ
                            ไปจนถึงบรรจุ เพื่อให้ลูกค้าทั่วประเทศได้รสชาติเดิมทุกครั้งที่สั่ง
                        </p>
                        <p className="mt-4 max-w-xl leading-8 text-white/60">
                            เพราะทุกคำสั่งซื้อคือความไว้วางใจ เราจึงดูแลทุกรายละเอียด ตั้งแต่ยืนยันรายการ
                            จนถึงการติดตามพัสดุ
                        </p>
                        <a href="/about" className="mt-8 inline-flex items-center gap-2 font-semibold text-[#ffb27a] hover:gap-4 transition-all">
                            อ่านเรื่องราวของเรา <ArrowRight size={18} />
                        </a>
                    </div>
                </div>
            </section>

            {/* ================= PROCESS ================= */}
            <section className="py-20 sm:py-28">
                <div className={wrap}>
                    <div className="reveal max-w-2xl mb-14">
                        <h2 className="f-display text-3xl sm:text-5xl font-bold leading-[1.2]">สั่งง่าย 4 ขั้นตอน</h2>
                        <p className="mt-4 text-lg leading-8 text-[#1a2b22]/65">
                            จากตะกร้าสินค้าถึงหน้าบ้านคุณ โดยไม่ต้องยุ่งยาก
                        </p>
                    </div>

                    <ol className="relative grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
                        <div className="absolute left-0 right-0 top-7 hidden lg:block border-t-2 border-dashed border-[#f26b1d]/40" aria-hidden="true" />
                        {steps.map(({ icon: Icon, title, text }, i) => (
                            <li key={title} className="reveal relative">
                                <span className="relative z-10 grid h-14 w-14 place-items-center rounded-full bg-[#f26b1d] text-white shadow-lg shadow-orange-300/50">
                                    <Icon size={22} />
                                </span>
                                <p className="mt-5 text-sm font-semibold text-[#f26b1d]">ขั้นที่ {i + 1}</p>
                                <h3 className="f-display mt-1 text-xl font-bold">{title}</h3>
                                <p className="mt-2 text-sm leading-7 text-[#1a2b22]/65 lg:pr-4">{text}</p>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            {/* ================= DELIVERY / CTA ================= */}
            <section className="px-4 sm:px-6 pb-20 sm:pb-28">
                <div className="reveal relative mx-auto max-w-7xl overflow-hidden rounded-[2.25rem] bg-[#f26b1d] text-white">
                    <img src={IMG.truck} alt="" aria-hidden="true" loading="lazy" className="absolute inset-y-0 right-0 hidden h-full w-1/2 object-cover lg:block [mask-image:linear-gradient(to_right,transparent,#000_45%)]" />
                    <div className="relative px-7 py-14 sm:px-14 sm:py-20 lg:w-[58%]">
                        <h2 className="f-display text-3xl sm:text-5xl font-bold leading-[1.2]">
                            อยู่ที่ไหนในไทย
                            <br />
                            เราส่งถึงคุณ
                        </h2>
                        <p className="mt-5 max-w-md leading-8 text-white/90">
                            บรรจุภัณฑ์ออกแบบมาสำหรับอาหารนึ่ง ประสานงานขนส่งเป็นขั้นตอน และติดตามสถานะได้
                        </p>
                        <a
                            href="/products"
                            className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#17372a] px-8 py-4 font-semibold text-white transition hover:bg-[#0f2519] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60"
                        >
                            สั่งซื้อเลย <ArrowRight size={18} />
                        </a>
                    </div>
                </div>
            </section>

            {/* ================= FOOTER ================= */}
            <footer className="bg-[#0f1c15] text-white">
                <div className={`${wrap} grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]`}>
                    <div>
                        <p className="f-display text-2xl font-bold">{BRAND}</p>
                        <p className="mt-4 max-w-sm text-sm leading-7 text-white/60">
                            ซาลาเปาและขนมจีบนึ่งสดใหม่ พร้อมบริการจัดส่งทั่วประเทศไทย
                        </p>
                    </div>
                    <nav aria-label="ลิงก์ด่วน" className="flex flex-col gap-3 text-sm text-white/70">
                        <p className="mb-1 font-semibold text-white">เมนูหลัก</p>
                        <a href="/" className="hover:text-[#ffb27a] transition">หน้าแรก</a>
                        <a href="/products" className="hover:text-[#ffb27a] transition">สินค้าทั้งหมด</a>
                        <a href="/about" className="hover:text-[#ffb27a] transition">เกี่ยวกับเรา</a>
                        <a href="/contact" className="hover:text-[#ffb27a] transition">ติดต่อเรา</a>
                    </nav>
                    <div className="flex flex-col gap-3 text-sm text-white/70">
                        <p className="mb-1 font-semibold text-white">บริการ</p>
                        <p>ซาลาเปาและขนมจีบ</p>
                        <p>จัดส่งทั่วประเทศ</p>
                        <p>ดูแลลูกค้า</p>
                    </div>
                </div>
                <div className="border-t border-white/10 py-6 text-center text-xs text-white/40">
                    © {new Date().getFullYear()} {BRAND} สงวนลิขสิทธิ์
                </div>
            </footer>
        </main>
    );
};

export default Home;