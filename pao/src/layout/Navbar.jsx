import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Package, ShoppingBasket, ReceiptText, LogOut, LayoutDashboard, ShieldCheck, ChevronDown, Menu, X } from "lucide-react";
import { cartAPI } from "../api/shopApi";
import { meAPI, logoutAPI } from "../api/adminApi";
import NoticeModal from "../components/NoticeModal.jsx";

const BRAND = "PAO EXPRESS"; // เปลี่ยนชื่อแบรนด์ที่เดียว
const BACKOFFICE = ["admin", "manager", "staff"];

const css = `
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600&family=Prompt:wght@600;700&display=swap');
.nav-root{font-family:'IBM Plex Sans Thai',system-ui,sans-serif}
.nav-brand{font-family:'Prompt','IBM Plex Sans Thai',sans-serif;letter-spacing:-.02em}
`;

const readUser = () => {
    try {
        const u = JSON.parse(localStorage.getItem("user") || "null");
        return u && typeof u === "object" ? u : null;
    } catch {
        return null;
    }
};

export default function Navbar() {
    const navigate = useNavigate();
    const [user, setUser] = useState(readUser); // อ่านจาก localStorage ก่อนเพื่อไม่ให้หน้ากะพริบ
    const [count, setCount] = useState(0);
    const [menu, setMenu] = useState(false);
    const [mobile, setMobile] = useState(false);
    const [bye, setBye] = useState(false);
    const menuRef = useRef(null);

    // ยืนยันสถานะ login กับ server (localStorage อาจค้างหลัง cookie หมดอายุ)
    useEffect(() => {
        if (!user) return;
        let alive = true;
        meAPI()
            .then(({ user: u }) => alive && setUser({ id: u.id, full_name: u.full_name, role: u.role }))
            .catch((err) => {
                const s = err?.response?.status;
                if (alive && (s === 401 || (s === 403 && err.response.data?.mfa_required))) {
                    try { localStorage.removeItem("user"); } catch { /* ignore */ }
                    setUser(null);
                }
            });
        return () => { alive = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // จำนวนในตะกร้า (เฉพาะผู้ที่ login) อัปเดตเมื่อมีเหตุการณ์ cart:changed
    useEffect(() => {
        if (!user) return;
        let alive = true;
        const load = () =>
            cartAPI().then((c) => alive && setCount(c.items.reduce((n, i) => n + i.quantity, 0))).catch(() => {});
        load();
        window.addEventListener("cart:changed", load);
        return () => { alive = false; window.removeEventListener("cart:changed", load); };
    }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (!menu) return;
        const onDown = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenu(false);
        const onKey = (e) => e.key === "Escape" && setMenu(false);
        document.addEventListener("mousedown", onDown);
        document.addEventListener("keydown", onKey);
        return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
    }, [menu]);

    const logout = async () => {
        setMenu(false);
        setMobile(false);
        try { await logoutAPI(); } catch { /* ออกจากระบบฝั่งหน้าเว็บอยู่ดี */ }
        try { localStorage.removeItem("user"); } catch { /* ignore */ }
        setUser(null);
        setCount(0);
        setBye(true);
    };

    const isStaff = BACKOFFICE.includes(user?.role);
    const initial = Array.from((user?.full_name || "?").trim())[0] || "?";
    const navLink = ({ isActive }) =>
        `rounded-full px-4 py-2 text-sm font-medium transition ${isActive ? "bg-[#17372a] text-white" : "text-[#1a2b22]/70 hover:bg-[#1a2b22]/5"}`;
    const menuItem = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[#1a2b22]/80 hover:bg-[#f8f6f1]";

    return (
        <header className="nav-root sticky top-0 z-40 border-b border-[#1a2b22]/10 bg-[#f8f6f1]/90 backdrop-blur">
            <style>{css}</style>
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
                {/* โลโก้ (ซ้าย) */}
                <Link to="/" className="flex items-center gap-3" aria-label={`${BRAND} หน้าแรก`}>
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-[#f28a43] to-[#e05a0e] text-white shadow-md shadow-orange-300/40"><Package size={21} /></span>
                    <span className="nav-brand hidden text-lg font-bold text-[#1a2b22] sm:block">{BRAND}</span>
                </Link>

                {/* เมนูหลัก (เดสก์ท็อป) */}
                <nav className="hidden items-center gap-1 md:flex" aria-label="เมนูหลัก">
                    <NavLink to="/" end className={navLink}>หน้าแรก</NavLink>
                    <NavLink to="/products" className={navLink}>สินค้า</NavLink>
                    <NavLink to="/about" className={navLink}>เกี่ยวกับเรา</NavLink>
                </nav>

                {/* ฝั่งขวา */}
                <div className="flex items-center gap-2">
                    {!user ? (
                        <>
                            <Link to="/login" className="rounded-full border border-[#1a2b22]/20 px-5 py-2 text-sm font-semibold text-[#1a2b22] transition hover:border-[#f26b1d] hover:text-[#f26b1d]">เข้าสู่ระบบ</Link>
                            <Link to="/register" className="hidden rounded-full bg-[#f26b1d] px-5 py-2 text-sm font-semibold text-white shadow-md shadow-orange-300/40 transition hover:bg-[#e05a0e] sm:block">สมัครสมาชิก</Link>
                        </>
                    ) : (
                        <>
                            <Link to="/cart" aria-label={`ตะกร้า ${count} ชิ้น`} className="relative grid h-10 w-10 place-items-center rounded-full text-[#1a2b22]/75 transition hover:bg-[#1a2b22]/5">
                                <ShoppingBasket size={20} />
                                {count > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-[20px] place-items-center rounded-full bg-[#f26b1d] px-1 text-[11px] font-bold text-white">{count > 99 ? "99+" : count}</span>}
                            </Link>

                            <div className="relative hidden md:block" ref={menuRef}>
                                <button
                                    onClick={() => setMenu((v) => !v)} aria-haspopup="menu" aria-expanded={menu}
                                    className="flex items-center gap-2 rounded-full border border-[#1a2b22]/15 bg-white py-1.5 pl-1.5 pr-3 text-sm font-medium transition hover:border-[#f26b1d]"
                                >
                                    <span className="grid h-7 w-7 place-items-center rounded-full bg-[#17372a] text-xs font-bold text-white">{initial}</span>
                                    <span className="max-w-[120px] truncate">{user.full_name}</span>
                                    <ChevronDown size={15} className={`transition ${menu ? "rotate-180" : ""}`} />
                                </button>
                                {menu && (
                                    <div role="menu" className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#1a2b22]/10 bg-white p-2 shadow-xl">
                                        <Link role="menuitem" to="/orders" onClick={() => setMenu(false)} className={menuItem}><ReceiptText size={17} /> คำสั่งซื้อของฉัน</Link>
                                        {isStaff && <Link role="menuitem" to="/admin" onClick={() => setMenu(false)} className={menuItem}><LayoutDashboard size={17} /> หลังบ้าน</Link>}
                                        <Link role="menuitem" to="/mfa-setup" onClick={() => setMenu(false)} className={menuItem}><ShieldCheck size={17} /> ความปลอดภัย (MFA)</Link>
                                        <button role="menuitem" onClick={logout} className={`${menuItem} text-red-600 hover:bg-red-50`}><LogOut size={17} /> ออกจากระบบ</button>
                                    </div>
                                )}
                            </div>
                        </>
                    )}

                    <button onClick={() => setMobile((v) => !v)} aria-label="เมนู" aria-expanded={mobile} className="grid h-10 w-10 place-items-center rounded-full hover:bg-[#1a2b22]/5 md:hidden">
                        {mobile ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>
            </div>

            {/* เมนูมือถือ */}
            {mobile && (
                <div className="border-t border-[#1a2b22]/10 bg-[#f8f6f1] px-5 py-3 md:hidden">
                    <Link to="/" onClick={() => setMobile(false)} className={menuItem}>หน้าแรก</Link>
                    <Link to="/products" onClick={() => setMobile(false)} className={menuItem}>สินค้า</Link>
                    {user ? (
                        <>
                            <Link to="/orders" onClick={() => setMobile(false)} className={menuItem}><ReceiptText size={17} /> คำสั่งซื้อของฉัน</Link>
                            {isStaff && <Link to="/admin" onClick={() => setMobile(false)} className={menuItem}><LayoutDashboard size={17} /> หลังบ้าน</Link>}
                            <Link to="/mfa-setup" onClick={() => setMobile(false)} className={menuItem}><ShieldCheck size={17} /> ความปลอดภัย (MFA)</Link>
                            <button onClick={logout} className={`${menuItem} text-red-600`}><LogOut size={17} /> ออกจากระบบ ({user.full_name})</button>
                        </>
                    ) : (
                        <Link to="/register" onClick={() => setMobile(false)} className={menuItem}>สมัครสมาชิก</Link>
                    )}
                </div>
            )}

            {bye && (
                <NoticeModal
                    type="success" title="ออกจากระบบเรียบร้อย" message="แล้วพบกันใหม่ครับ" confirmLabel="ตกลง" autoCloseMs={1500}
                    onConfirm={() => { setBye(false); navigate("/", { replace: true }); }}
                />
            )}
        </header>
    );
}