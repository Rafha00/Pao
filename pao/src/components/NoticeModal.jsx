import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, AlertCircle, AlertTriangle, Info, ShieldAlert } from "lucide-react";

const css = `
@keyframes nm-in{from{opacity:0;transform:translateY(14px) scale(.96)}to{opacity:1;transform:none}}
@keyframes nm-bg{from{opacity:0}to{opacity:1}}
@keyframes nm-bar{from{width:100%}to{width:0}}
.nm-card{animation:nm-in .28s cubic-bezier(.22,1,.36,1) both}
.nm-bg{animation:nm-bg .2s ease both}
.nm-bar{animation-name:nm-bar;animation-timing-function:linear;animation-fill-mode:forwards}
@media (prefers-reduced-motion:reduce){.nm-card,.nm-bg{animation:none}}
`;

const TONES = {
    success: { icon: CheckCircle2, wrap: "bg-green-100 text-green-600", btn: "from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 focus-visible:ring-green-200", bar: "bg-green-500" },
    error: { icon: AlertCircle, wrap: "bg-red-100 text-red-600", btn: "from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 focus-visible:ring-red-200", bar: "bg-red-500" },
    warning: { icon: AlertTriangle, wrap: "bg-orange-100 text-orange-600", btn: "from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 focus-visible:ring-orange-200", bar: "bg-orange-500" },
    danger: { icon: ShieldAlert, wrap: "bg-red-100 text-red-600", btn: "from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 focus-visible:ring-red-200", bar: "bg-red-500" },
    info: { icon: Info, wrap: "bg-blue-100 text-blue-600", btn: "from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 focus-visible:ring-blue-200", bar: "bg-blue-500" },
};

/**
 * popup แจ้งเตือน / ยืนยัน ใช้ได้ทั้งโปรเจกต์
 * - ปุ่มเดียว (ไม่ส่ง cancelLabel): แจ้งให้ทราบ  Esc / คลิกพื้นหลัง = onConfirm
 * - สองปุ่ม (ส่ง cancelLabel): ขอให้ยืนยัน  Esc / คลิกพื้นหลัง = onCancel (โฟกัสเริ่มที่ปุ่มยกเลิก ปลอดภัยกว่า)
 * - autoCloseMs: ปิดเองพร้อมแถบนับเวลา (เฉพาะแบบปุ่มเดียว)
 * ข้อความ title/message แสดงเป็น text ธรรมดา (React escape ให้)
 */
export default function NoticeModal({
    type = "info", title, message, confirmLabel = "รับทราบ", cancelLabel,
    onConfirm, onCancel, autoCloseMs, busy = false,
}) {
    const tone = TONES[type] || TONES.info;
    const Icon = tone.icon;
    const uid = useId();
    const boxRef = useRef(null);
    const confirmRef = useRef(null);
    const cancelRef = useRef(null);

    const dismiss = cancelLabel ? onCancel : onConfirm;
    const latest = useRef({});
    latest.current = { dismiss, onConfirm, busy };

    useEffect(() => {
        const prev = document.activeElement;
        (cancelRef.current || confirmRef.current)?.focus();

        const onKey = (e) => {
            if (e.key === "Escape") {
                e.stopPropagation(); // ไม่ให้ popup ด้านล่างปิดตามไปด้วย
                if (!latest.current.busy) latest.current.dismiss?.();
            }
            if (e.key === "Tab") {
                const f = boxRef.current?.querySelectorAll("button:not([disabled])");
                if (!f?.length) return;
                const first = f[0];
                const last = f[f.length - 1];
                if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
                else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
            }
        };
        document.addEventListener("keydown", onKey, true);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey, true);
            document.body.style.overflow = overflow;
            prev?.focus?.();
        };
    }, []);

    useEffect(() => {
        if (!autoCloseMs || cancelLabel) return;
        const t = setTimeout(() => latest.current.onConfirm?.(), autoCloseMs);
        return () => clearTimeout(t);
    }, [autoCloseMs, cancelLabel]);

    const primary = `h-11 rounded-xl bg-gradient-to-r ${tone.btn} px-6 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-4 transition disabled:opacity-60 disabled:cursor-not-allowed`;

    return createPortal(
        <div
            className="nm-bg fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
            onMouseDown={(e) => e.target === e.currentTarget && !busy && dismiss?.()}
        >
            <style>{css}</style>
            <div
                ref={boxRef}
                role="alertdialog"
                aria-modal="true"
                aria-labelledby={`${uid}-t`}
                aria-describedby={`${uid}-d`}
                className="nm-card relative w-full max-w-sm overflow-hidden rounded-2xl bg-white p-6 text-center shadow-2xl"
            >
                <div className={`mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full ${tone.wrap}`}>
                    <Icon size={28} />
                </div>
                <h3 id={`${uid}-t`} className="text-lg font-bold text-gray-800">{title}</h3>
                {message && <p id={`${uid}-d`} className="mt-2 text-sm leading-6 text-gray-500">{message}</p>}

                <div className={`mt-6 ${cancelLabel ? "grid grid-cols-2 gap-3" : ""}`}>
                    {cancelLabel && (
                        <button
                            ref={cancelRef} type="button" onClick={onCancel} disabled={busy}
                            className="h-11 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gray-200 transition disabled:opacity-60"
                        >
                            {cancelLabel}
                        </button>
                    )}
                    <button ref={confirmRef} type="button" onClick={onConfirm} disabled={busy} className={`${primary} ${cancelLabel ? "" : "w-full"}`}>
                        {busy ? "กำลังดำเนินการ..." : confirmLabel}
                    </button>
                </div>

                {autoCloseMs && !cancelLabel && (
                    <div className="absolute inset-x-0 bottom-0 h-1 bg-gray-100" aria-hidden="true">
                        <div className={`nm-bar h-full ${tone.bar}`} style={{ animationDuration: `${autoCloseMs}ms` }} />
                    </div>
                )}
            </div>
        </div>,
        document.body
    );
}