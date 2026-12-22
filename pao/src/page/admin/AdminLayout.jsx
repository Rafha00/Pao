import { NavLink, Outlet, useNavigate, useOutletContext } from "react-router-dom";
import { LayoutDashboard, Users, ScrollText, LogOut, ShieldCheck, Package } from "lucide-react";
import { logoutAPI } from "../../api/adminApi";
import { ROLE_LABELS } from "./ui";

// เมนูแสดงเฉพาะที่บทบาทนั้นมีสิทธิ์ (perm = null คือทุกบทบาทหลังบ้านเห็น, roles = จำกัดเฉพาะบทบาท)
const links = [
    {to: "/" , label: "กลับไปหน้าแรก", icon: LayoutDashboard, end: true, perm: null, roles: null},
    { to: "/admin", label: "ภาพรวม", icon: LayoutDashboard, end: true, perm: null, roles: null },
    { to: "/admin/products", label: "สินค้า", icon: Package, perm: "products.view", roles: null },
    { to: "/admin/users", label: "ผู้ใช้", icon: Users, perm: "users.manage", roles: null },
    { to: "/admin/audit", label: "ประวัติการกระทำ", icon: ScrollText, perm: "audit.view", roles: ["admin"] },
];

export default function AdminLayout() {
    const ctx = useOutletContext() || {}; // { user, permissions } จาก AdminGuard
    const user = ctx.user || {};
    const permissions = Array.isArray(ctx.permissions) ? ctx.permissions : [];
    const navigate = useNavigate();

    const visible = links.filter((l) => {
        const hasPerm = !l.perm || permissions.includes(l.perm);
        const hasRole = !l.roles || l.roles.includes(user.role);
        return hasPerm && hasRole;
    });

    const logout = async () => {
        try { await logoutAPI(); } catch { /* ออกจากหน้าอยู่ดี */ }
        try { localStorage.removeItem("user"); } catch { /* ignore */ }
        navigate("/login", { replace: true });
    };

    const roleLabel = ROLE_LABELS[user.role] || user.role || "ผู้ดูแลระบบ";
    const initial = (user.full_name || "A").trim().charAt(0).toUpperCase();

    return (
        <div className="min-h-screen bg-slate-50/80 text-slate-800 lg:flex">
            <aside className="border-b border-slate-200/80 bg-white shadow-sm lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-72 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r lg:shadow-none">
                {/* Brand Header */}
                <div className="flex items-center justify-between gap-3 px-4 py-3.5 lg:border-b lg:border-slate-100 lg:px-5 lg:py-5">
                    <div className="flex items-center gap-3">
                        <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-sm shadow-orange-500/25">
                            <ShieldCheck size={20} />
                        </div>
                        <div className="min-w-0">
                            <p className="truncate text-sm font-bold tracking-tight text-slate-900">หลังบ้าน</p>
                            <span className="mt-0.5 inline-flex items-center rounded-full bg-orange-50 px-2 py-0.5 text-[11px] font-medium text-orange-700 ring-1 ring-inset ring-orange-200/70">
                                {roleLabel}
                            </span>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={logout}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 lg:hidden"
                    >
                        <LogOut size={15} /> ออก
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex flex-1 gap-1.5 overflow-x-auto px-3 py-2.5 lg:flex-col lg:overflow-y-auto lg:px-3.5 lg:py-4" aria-label="เมนูหลังบ้าน">
                    <p className="hidden px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 lg:block">
                        เมนูจัดการ
                    </p>
                    {visible.map(({ to, label, icon: Icon, end }) => (
                        <NavLink
                            key={to}
                            to={to}
                            end={end}
                            className={({ isActive }) =>
                                `group relative flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                                    isActive
                                        ? "bg-orange-50/90 text-orange-700 shadow-xs ring-1 ring-orange-200/70"
                                        : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                                }`
                            }
                        >
                            {({ isActive }) => (
                                <>
                                    <span
                                        className={`grid h-8 w-8 place-items-center rounded-lg transition-colors ${
                                            isActive
                                                ? "bg-orange-500 text-white shadow-xs shadow-orange-500/30"
                                                : "bg-slate-100 text-slate-500 group-hover:bg-white group-hover:text-slate-700"
                                        }`}
                                    >
                                        <Icon size={16} />
                                    </span>
                                    <span className="truncate">{label}</span>
                                </>
                            )}
                        </NavLink>
                    ))}
                </nav>

                {/* Desktop Footer User Card */}
                <div className="hidden border-t border-slate-100 bg-slate-50/60 p-3.5 lg:block">
                    <div className="flex items-center gap-3 rounded-xl border border-slate-200/70 bg-white p-2.5">
                        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-900 text-xs font-bold text-white">
                            {initial}
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-slate-800">
                                {user.full_name || "ผู้ใช้งาน"}
                            </p>
                            <p className="truncate text-[11px] text-slate-400">{roleLabel}</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={logout}
                        className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    >
                        <LogOut size={16} /> ออกจากระบบ
                    </button>
                </div>
            </aside>

            <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl">
                    <Outlet context={ctx} />
                </div>
            </main>
        </div>
    );
}