import { Link, useOutletContext } from "react-router-dom";
import { Ban } from "lucide-react";

// ครอบหน้าที่ต้องมีสิทธิ์เฉพาะ เช่น <RequirePermission perm="users.manage"><AdminUsers /></RequirePermission>
// (ซ่อนหน้าเพื่อ UX เท่านั้น backend ตรวจสิทธิ์จริงทุก request)
export default function RequirePermission({ perm, children }) {
    const { permissions } = useOutletContext();
    if (permissions.includes(perm)) return children;
    return (
        <div className="mx-auto mt-16 max-w-sm rounded-3xl border border-gray-100 bg-white p-8 text-center shadow-sm">
            <span className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-red-100 text-red-500"><Ban size={30} /></span>
            <h1 className="text-xl font-bold text-gray-800">บทบาทของคุณไม่มีสิทธิ์ในหน้านี้</h1>
            <p className="mt-2 text-sm leading-6 text-gray-500">หากต้องการใช้งาน กรุณาติดต่อผู้ดูแลระบบ</p>
            <Link to="/admin" className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl bg-orange-500 text-sm font-semibold text-white hover:bg-orange-600">กลับภาพรวม</Link>
        </div>
    );
}