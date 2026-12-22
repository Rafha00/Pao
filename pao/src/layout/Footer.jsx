const Footer = ({
    brand = "PAO EXPRESS",
    wrap = "max-w-7xl mx-auto px-5 sm:px-8",
}) => {
    return (
        <footer className="relative overflow-hidden bg-[#17251d] text-[#fff8e9]">

            {/* Decorative background */}
            <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#f28b36]/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-40 -left-20 h-80 w-80 rounded-full bg-[#f4c98b]/10 blur-3xl" />

            <div className={`${wrap} relative grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10`}>

                {/* BRAND */}
                <div className="lg:col-span-1">
                    <div className="mb-5 flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f28b36] text-2xl shadow-lg shadow-orange-900/20">
                            <span>🥟</span>
                        </div>
                        <div>
                            <p className="f-display text-2xl font-extrabold tracking-tight">
                                {brand}
                            </p>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#f4b36e]">
                                Fresh Food Delivery
                            </p>
                        </div>
                    </div>

                    <p className="max-w-xs text-sm leading-7 text-white/60">
                        ส่งมอบความอร่อย สดใหม่จากครัวถึงมือคุณ
                        ด้วยบริการจัดส่งซาลาเปาและขนมจีบ
                        ที่พร้อมให้บริการทั่วประเทศไทย
                    </p>

                    <div className="mt-6 flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-[#f28b36]" />
                        <span className="text-xs font-medium text-[#f4c98b]">
                            Freshness Delivered Nationwide
                        </span>
                    </div>
                </div>

                {/* QUICK LINKS */}
                <div>
                    <h3 className="mb-6 text-base font-bold text-white">
                        เมนูหลัก
                    </h3>

                    <div className="flex flex-col gap-4 text-sm text-white/60">
                        <a href="/" className="transition hover:translate-x-1 hover:text-[#f4b36e]">
                            หน้าแรก
                        </a>
                        <a href="/products" className="transition hover:translate-x-1 hover:text-[#f4b36e]">
                            สินค้าทั้งหมด
                        </a>
                        <a href="/about" className="transition hover:translate-x-1 hover:text-[#f4b36e]">
                            เกี่ยวกับเรา
                        </a>
                        <a href="/contact" className="transition hover:translate-x-1 hover:text-[#f4b36e]">
                            ติดต่อเรา
                        </a>
                    </div>
                </div>

                {/* SERVICES */}
                <div>
                    <h3 className="mb-6 text-base font-bold text-white">
                        บริการของเรา
                    </h3>

                    <div className="flex flex-col gap-4 text-sm text-white/60">
                        <p className="flex items-center gap-3">
                            <span className="text-[#f28b36]">✦</span>
                            ซาลาเปานึ่งสดใหม่
                        </p>
                        <p className="flex items-center gap-3">
                            <span className="text-[#f28b36]">✦</span>
                            ขนมจีบคุณภาพดี
                        </p>
                        <p className="flex items-center gap-3">
                            <span className="text-[#f28b36]">✦</span>
                            จัดส่งสินค้าทั่วประเทศ
                        </p>
                        <p className="flex items-center gap-3">
                            <span className="text-[#f28b36]">✦</span>
                            บริการดูแลลูกค้า
                        </p>
                    </div>
                </div>

                {/* CONTACT */}
                <div>
                    <h3 className="mb-6 text-base font-bold text-white">
                        ติดต่อและช่วยเหลือ
                    </h3>

                    <div className="space-y-5 text-sm">

                        {/* Email */}
                        <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-[#f4b36e]">
                                ✉
                            </div>
                            <div>
                                <p className="mb-1 text-xs text-white/40">
                                    Support Email
                                </p>
                                <a
                                    href="mailto:support@yourdomain.com"
                                    className="break-all text-white/80 transition hover:text-[#f4b36e]"
                                >
                                    support@yourdomain.com
                                </a>
                            </div>
                        </div>

                        {/* Phone */}
                        <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-[#f4b36e]">
                                ☎
                            </div>
                            <div>
                                <p className="mb-1 text-xs text-white/40">
                                    Customer Support
                                </p>
                                <a
                                    href="tel:02XXXXXXXX"
                                    className="text-white/80 transition hover:text-[#f4b36e]"
                                >
                                    02-XXX-XXXX
                                </a>
                            </div>
                        </div>

                        {/* Location */}
                        <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-[#f4b36e]">
                                📍
                            </div>
                            <div>
                                <p className="mb-1 text-xs text-white/40">
                                    Our Location
                                </p>
                                <p className="leading-6 text-white/70">
                                    ที่อยู่บริษัทของคุณ<br />
                                    จังหวัด / ประเทศไทย
                                </p>
                            </div>
                        </div>

                    </div>
                </div>
            </div>

            {/* BOTTOM BAR */}
            <div className="relative border-t border-white/10">
                <div className={`${wrap} flex flex-col items-center justify-between gap-4 py-6 text-center sm:flex-row sm:text-left`}>
                    <p className="text-xs text-white/40">
                        © {new Date().getFullYear()} {brand}. All Rights Reserved.
                    </p>

                    <div className="flex items-center gap-2 text-xs text-white/40">
                        <span className="h-2 w-2 rounded-full bg-[#f28b36]" />
                        Made with care. Delivered with quality.
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;