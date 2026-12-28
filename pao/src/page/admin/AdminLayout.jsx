import { NavLink, Outlet, useNavigate, useOutletContext } from "react-router-dom";
import { LayoutDashboard, Users, ScrollText, LogOut, ShieldCheck, Package, ReceiptText } from "lucide-react";
import { logoutAPI } from "../../api/adminApi";
import { ROLE_LABELS } from "./Ui";

// เมนูแสดงเฉพาะที่บทบาทนั้นมีสิทธิ์ (perm = null คือทุกบทบาทหลังบ้านเห็น)
const links = [
    { to: "/admin", label: "ภาพรวม", icon: LayoutDashboard, end: true, perm: null },
    { to: "/admin/orders", label: "ออเดอร์", icon: ReceiptText, perm: "orders.view" },
    { to: "/admin/products", label: "สินค้า", icon: Package, perm: "products.view" },
    { to: "/admin/users", label: "ผู้ใช้", icon: Users, perm: "users.manage" },
    { to: "/admin/audit", label: "ประวัติการกระทำ", icon: ScrollText, perm: "audit.view" },
];

export default function AdminLayout() {
    const ctx = useOutletContext(); // { user, permissions } จาก AdminGuard
    const navigate = useNavigate();
    const visible = links.filter((l) => !l.perm || ctx.permissions.includes(l.perm));

    const logout = async () => {
        try { await logoutAPI(); } catch { /* ออกจากหน้าอยู่ดี */ }
        try { localStorage.removeItem("user"); } catch { /* ignore */ }
        navigate("/login", { replace: true });
    };

    return (
        <div className="min-h-screen bg-gray-50 text-gray-800 lg:flex">
            <aside className="border-b border-gray-200 bg-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
                <div className="flex items-center justify-between gap-3 px-5 py-4 lg:block lg:py-6">
                    <div className="flex items-center gap-3">
                        <span className="grid h-10 w-10 place-items-center rounded-xl bg-orange-500 text-white"><ShieldCheck size={20} /></span>
                        <div>
                            <p className="font-bold leading-tight">หลังบ้าน</p>
                            <p className="text-xs text-gray-400">{ROLE_LABELS[ctx.user.role] || ctx.user.role}</p>
                        </div>
                    </div>
                    <button onClick={logout} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-500 hover:bg-gray-100 lg:hidden">
                        <LogOut size={16} /> ออก
                    </button>
                </div>

                <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-4 lg:pb-0" aria-label="เมนูหลังบ้าน">
                    {visible.map(({ to, label, icon: Icon, end }) => (
                        <NavLink
                            key={to} to={to} end={end}
                            className={({ isActive }) =>
                                `flex shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                                    isActive ? "bg-orange-50 text-orange-600" : "text-gray-500 hover:bg-gray-100"
                                }`
                            }
                        >
                            <Icon size={18} /> {label}
                        </NavLink>
                    ))}
                </nav>

                <div className="hidden lg:absolute lg:bottom-0 lg:block lg:w-full lg:border-t lg:border-gray-100 lg:p-4">
                    <p className="truncate px-2 text-sm font-semibold">{ctx.user.full_name}</p>
                    <button onClick={logout} className="mt-2 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-gray-500 hover:bg-gray-100">
                        <LogOut size={16} /> ออกจากระบบ
                    </button>
                </div>
            </aside>

            <main className="min-w-0 flex-1 p-4 sm:p-8">
                <Outlet context={ctx} />
            </main>
        </div>
    );
}