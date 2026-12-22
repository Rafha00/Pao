import { useState } from "react";
import NoticeModal from "./NoticeModal";

// ข้อความ error จาก API เป็นข้อความที่ server กำหนดเอง แสดงเป็น text ธรรมดา (React escape ให้)
export const apiError = (err) => {
    if (!err?.response) return "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้";
    if (err.response.status === 429) return "คำขอถี่เกินไป กรุณารอสักครู่";
    const m = err.response.data?.message;
    return typeof m === "string" && m.length < 200 ? m : "เกิดข้อผิดพลาด กรุณาลองใหม่";
};

/**
 * ลำดับ popup มาตรฐาน: ยืนยัน/ยกเลิก -> สำเร็จ | ยกเลิกแล้ว | ผิดพลาด
 * action = { type, title, text, confirmLabel, run: async () => result, doneTitle, doneText (ข้อความหรือฟังก์ชัน(result)),
 *            cancelText, silentSuccess, onDone(result) }
 * onFinish เรียกเมื่อ popup สุดท้ายถูกปิด  ถ้า run ล้มเหลว จะส่ง (failed = true) ให้ onFinish เพื่อโหลดข้อมูลใหม่
 */
export default function ConfirmFlow({ action, onFinish }) {
    const [phase, setPhase] = useState({ kind: "confirm" });
    const [busy, setBusy] = useState(false);

    const confirm = async () => {
        if (busy) return;
        setBusy(true);
        try {
            const result = await action.run();
            action.onDone?.(result);
            if (action.silentSuccess) return onFinish();
            setPhase({
                kind: "result", type: "success", title: action.doneTitle || "ดำเนินการเรียบร้อย", autoCloseMs: 2800,
                message: typeof action.doneText === "function" ? action.doneText(result) : action.doneText,
            });
        } catch (e) {
            setPhase({ kind: "result", type: "error", title: "ดำเนินการไม่สำเร็จ", message: apiError(e), failed: true });
        } finally {
            setBusy(false);
        }
    };

    const cancel = () =>
        setPhase({ kind: "result", type: "info", title: "ยกเลิกการดำเนินการแล้ว", message: action.cancelText || "ไม่มีการเปลี่ยนแปลงใด ๆ", autoCloseMs: 1600 });

    if (phase.kind === "confirm") {
        return (
            <NoticeModal
                type={action.type || "warning"} title={action.title} message={action.text}
                confirmLabel={action.confirmLabel || "ยืนยัน"} cancelLabel="ยกเลิก" busy={busy}
                onConfirm={confirm} onCancel={cancel}
            />
        );
    }
    return (
        <NoticeModal
            type={phase.type} title={phase.title} message={phase.message}
            confirmLabel="ตกลง" autoCloseMs={phase.autoCloseMs} onConfirm={() => onFinish(!!phase.failed)}
        />
    );
}