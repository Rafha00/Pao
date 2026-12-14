import { useState } from "react";
import NoticeModal from "../../components/NoticeModal";
import { apiError } from "./ui";

/**
 * ลำดับ popup มาตรฐานของหลังบ้าน: ยืนยัน/ยกเลิก -> สำเร็จ | ยกเลิกแล้ว | ผิดพลาด
 * action = { type, title, text, confirmLabel, run: async () => {}, doneTitle, doneText,
 *            cancelText, silentSuccess, onDone }
 * onDone เรียกทันทีเมื่อ run สำเร็จ (ใช้รีเฟรชข้อมูล) / onFinish เรียกเมื่อ popup สุดท้ายถูกปิด
 */
export default function ConfirmFlow({ action, onFinish }) {
    const [phase, setPhase] = useState({ kind: "confirm" });
    const [busy, setBusy] = useState(false);

    const confirm = async () => {
        if (busy) return;
        setBusy(true);
        try {
            await action.run();
            action.onDone?.();
            if (action.silentSuccess) return onFinish();
            setPhase({ kind: "result", type: "success", title: action.doneTitle || "ดำเนินการเรียบร้อย", message: action.doneText, autoCloseMs: 2800 });
        } catch (e) {
            setPhase({ kind: "result", type: "error", title: "ดำเนินการไม่สำเร็จ", message: apiError(e) });
        } finally {
            setBusy(false);
        }
    };

   const cancel = () =>
  setPhase({
    kind: "result",
    type: "info",
    title: "ยกเลิกการดำเนินการแล้ว",
    message: action?.cancelText || "ไม่มีการเปลี่ยนแปลงใด ๆ",
    autoCloseMs: 1600,
  });

if (!phase) return null;

if (phase.kind === "confirm") {
  if (!action) return null;

  return (
    <NoticeModal
      type={action.type || "warning"}
      title={action.title || ""}
      message={action.text || ""}
      confirmLabel={action.confirmLabel || "ยืนยัน"}
      cancelLabel="ยกเลิก"
      busy={busy}
      onConfirm={confirm}
      onCancel={cancel}
    />
  );
}

return (
  <NoticeModal
    type={phase.type || "info"}
    title={phase.title || ""}
    message={phase.message || ""}
    confirmLabel="ตกลง"
    autoCloseMs={phase.autoCloseMs}
    onConfirm={onFinish}
  />
);
}