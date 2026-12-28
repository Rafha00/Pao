import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

export const fmtDate = (d) =>
    d ? new Date(d).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" }) : "—";

// ข้อความ error จาก admin API เป็นข้อความที่ server กำหนดเอง แสดงเป็น text ธรรมดา (React escape ให้)
export const apiError = (err) => {
    const s = err?.response?.status;
    if (!err?.response) return "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้";
    if (s === 429) return "คำขอถี่เกินไป กรุณารอสักครู่";
    const m = err.response.data?.message;
    return typeof m === "string" && m.length < 200 ? m : "เกิดข้อผิดพลาด กรุณาลองใหม่";
};

export function Spinner({ label = "กำลังโหลด..." }) {
    return (
        <div className="flex items-center justify-center gap-3 py-16 text-gray-400">
            <Loader2 className="animate-spin" size={20} /> {label}
        </div>
    );
}

export function Badge({ tone = "gray", children }) {
    const tones = {
        gray: "bg-gray-100 text-gray-600",
        green: "bg-green-100 text-green-700",
        red: "bg-red-100 text-red-600",
        orange: "bg-orange-100 text-orange-700",
        amber: "bg-amber-100 text-amber-700",
        blue: "bg-blue-100 text-blue-700",
    };
    return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function Pager({ page, pageSize, total, onChange }) {
    const pages = Math.max(1, Math.ceil(total / pageSize));
    return (
        <div className="flex items-center justify-between gap-3 border-t border-gray-100 px-4 py-3 text-sm text-gray-500">
            <span>ทั้งหมด {total.toLocaleString("th-TH")} รายการ</span>
            <div className="flex items-center gap-2">
                <button
                    onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="หน้าก่อนหน้า"
                    className="grid h-9 w-9 place-items-center rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40"
                >
                    <ChevronLeft size={16} />
                </button>
                <span className="min-w-[72px] text-center">{page} / {pages}</span>
                <button
                    onClick={() => onChange(page + 1)} disabled={page >= pages} aria-label="หน้าถัดไป"
                    className="grid h-9 w-9 place-items-center rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40"
                >
                    <ChevronRight size={16} />
                </button>
            </div>
        </div>
    );
}

export const ROLE_LABELS = { customer: "ลูกค้า", staff: "พนักงาน", manager: "ผู้จัดการ", admin: "แอดมิน" };

// ชื่อการกระทำใน audit log
export const ACTION_LABELS = {
    "user.role_changed": "เปลี่ยนบทบาท",
    "user.activated": "เปิดใช้งานบัญชี",
    "user.deactivated": "ระงับบัญชี",
    "user.unlocked": "ปลดล็อกบัญชี",
    "product.created": "เพิ่มสินค้า",
    "product.updated": "แก้ไขสินค้า",
    "product.activated": "แสดงสินค้า",
    "product.deactivated": "ซ่อนสินค้า",
    "product.image_added": "เพิ่มรูปสินค้า",
    "product.image_removed": "ลบรูปสินค้า",
    "product.image_primary": "เปลี่ยนรูปหลักสินค้า",
    "order.confirmed": "ยืนยันคำสั่งซื้อ",
    "order.shipped": "จัดส่งคำสั่งซื้อ",
    "order.cancelled": "ยกเลิกคำสั่งซื้อ",
};

// สถานะออเดอร์ตาม enum order_status [ชื่อไทย, โทนสีของ Badge]
export const ORDER_STATUS = {
    pending_payment: ["รอชำระเงิน", "amber"],
    paid: ["ชำระเงินแล้ว", "green"],
    awaiting_shipment: ["รอจัดส่ง", "blue"],
    shipped: ["จัดส่งแล้ว", "orange"],
    cancelled: ["ยกเลิก", "red"],
};
export const describeLog = (log) => {
    const base = ACTION_LABELS[log.action] || log.action;
    if (log.action === "user.role_changed" && log.meta) return `${base}: ${ROLE_LABELS[log.meta.from] || log.meta.from} → ${ROLE_LABELS[log.meta.to] || log.meta.to}`;
    if (log.action.startsWith("product.") && log.meta?.name) return `${base}: ${log.meta.name}`;
    if (log.action.startsWith("order.") && log.meta?.order_no) return `${base}: ${log.meta.order_no}`;
    return base;
};