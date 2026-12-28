// ส่งอีเมลได้ 2 แบบ เลือกที่ .env:
//   MAIL_PROVIDER=smtp    (ต้อง npm i nodemailer)  SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS
//   MAIL_PROVIDER=resend  RESEND_API_KEY
// ทั้งสองแบบต้องมี MAIL_FROM และ FRONTEND_URL
// ถ้าไม่ตั้ง MAIL_PROVIDER และไม่ใช่ production จะพิมพ์อีเมลลง terminal แทน (ใช้ทดสอบ)
let transporter;

const provider = () => (process.env.MAIL_PROVIDER || "").toLowerCase();
// ชื่อแบรนด์ในอีเมล ตั้งที่ .env: APP_NAME="PAO EXPRESS"
const appName = () => process.env.APP_NAME || "BAO EXPRESS";
const baseUrl = () => (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");

const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// กันการยิงอีเมลซ้ำหาเหยื่อ (mail bombing): ส่งได้ 1 ฉบับต่อ key ต่อช่วงเวลา
const sent = new Map();
const allow = (key, ms) => {
    const now = Date.now();
    if (sent.size > 5000) for (const [k, t] of sent) if (now - t > ms) sent.delete(k);
    const last = sent.get(key);
    if (last && now - last < ms) return false;
    sent.set(key, now);
    return true;
};

async function sendMail({ to, subject, html, text }) {
    const from = process.env.MAIL_FROM;
    try {
        if (provider() === "resend") {
            const r = await fetch("https://api.resend.com/emails", {
                method: "POST",
                headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
                body: JSON.stringify({ from, to: [to], subject, html, text }),
            });
            if (!r.ok) {
                // แสดงเหตุผลที่ Resend ส่งกลับมา (ไม่มีข้อมูลลับ) เพื่อให้ดีบักง่าย
                const detail = (await r.text().catch(() => "")).slice(0, 300);
                throw new Error(`Resend ตอบ ${r.status}: ${detail}`);
            }
            return true;
        }
        if (provider() === "smtp") {
            if (!transporter) {
                const { default: nodemailer } = await import("nodemailer");
                transporter = nodemailer.createTransport({
                    host: process.env.SMTP_HOST,
                    port: Number(process.env.SMTP_PORT) || 587,
                    secure: process.env.SMTP_SECURE === "true", // true สำหรับพอร์ต 465
                    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
                });
            }
            await transporter.sendMail({ from, to, subject, html, text });
            return true;
        }
        if (process.env.NODE_ENV !== "production") {
            console.log(`\n[DEV MAIL] to: ${to}\nsubject: ${subject}\n${text}\n`);
            return true;
        }
        console.error("MAIL_PROVIDER ยังไม่ได้ตั้งค่า จึงส่งอีเมลไม่ได้");
        return false;
    } catch (e) {
        console.error("sendMail error:", e.message);
        return false;
    }
}

const wrap = (title, inner) => `<!doctype html><html lang="th"><body style="margin:0;background:#fffaf5;font-family:Arial,Helvetica,sans-serif;color:#1f2937">
<div style="max-width:480px;margin:24px auto;background:#fff;border-radius:16px;padding:28px;border:1px solid #f3e8dd">
<div style="font-weight:700;color:#e96d2c;letter-spacing:1px;margin-bottom:16px">${esc(appName())}</div>
<h2 style="margin:0 0 12px;font-size:20px">${title}</h2>${inner}
<p style="margin-top:24px;font-size:12px;color:#9ca3af">อีเมลนี้ส่งโดยอัตโนมัติ กรุณาอย่าตอบกลับ</p></div></body></html>`;

const button = (href, label) =>
    `<p style="margin:20px 0"><a href="${href}" style="display:inline-block;background:#f97316;color:#fff;text-decoration:none;padding:12px 22px;border-radius:12px;font-weight:600">${label}</a></p>`;

// token อยู่ใน fragment (#) จึงไม่ถูกส่งไปกับ request ไป server หรือ header Referer
export const sendResetEmail = ({ to, name, token, minutes }) => {
    const link = `${baseUrl()}/reset-password#token=${token}`;
    return sendMail({
        to,
        subject: `ตั้งรหัสผ่านใหม่ - ${appName()}`,
        text: `สวัสดี ${name || ""}\n\nเราได้รับคำขอตั้งรหัสผ่านใหม่ กดลิงก์นี้ภายใน ${minutes} นาที:\n${link}\n\nหากคุณไม่ได้เป็นผู้ขอ ไม่ต้องทำอะไร รหัสผ่านเดิมยังใช้ได้ตามปกติ`,
        html: wrap(
            "ตั้งรหัสผ่านใหม่",
            `<p>สวัสดี ${esc(name)}</p><p>เราได้รับคำขอตั้งรหัสผ่านใหม่สำหรับบัญชีของคุณ ลิงก์นี้ใช้ได้ภายใน <b>${minutes} นาที</b> และใช้ได้ครั้งเดียว</p>
${button(link, "ตั้งรหัสผ่านใหม่")}<p style="font-size:13px;color:#6b7280">หากคุณไม่ได้เป็นผู้ขอ ไม่ต้องทำอะไร รหัสผ่านเดิมยังใช้ได้ตามปกติ</p>`
        ),
    });
};

export const sendVerifyEmail = ({ to, name, token, hours }) => {
    const link = `${baseUrl()}/verify-email#token=${token}`;
    return sendMail({
        to,
        subject: `ยืนยันอีเมลของคุณ - ${appName()}`,
        text: `สวัสดี ${name || ""}\n\nขอบคุณที่สมัครสมาชิก กดลิงก์นี้เพื่อยืนยันอีเมลภายใน ${hours} ชั่วโมง:\n${link}\n\nหากคุณไม่ได้สมัครสมาชิก ไม่ต้องทำอะไร และอย่ากดลิงก์นี้`,
        html: wrap(
            "ยืนยันอีเมลของคุณ",
            `<p>สวัสดี ${esc(name)}</p><p>ขอบคุณที่สมัครสมาชิก กดปุ่มด้านล่างเพื่อยืนยันอีเมล ลิงก์นี้ใช้ได้ภายใน <b>${hours} ชั่วโมง</b> และใช้ได้ครั้งเดียว</p>
${button(link, "ยืนยันอีเมล")}<p style="font-size:13px;color:#6b7280">หากคุณไม่ได้สมัครสมาชิก ไม่ต้องทำอะไร และอย่ากดลิงก์นี้</p>`
        ),
    });
};

export const sendPasswordChangedEmail = ({ to, name }) =>
    sendMail({
        to,
        subject: `รหัสผ่านของคุณถูกเปลี่ยนแล้ว - ${appName()}`,
        text: `สวัสดี ${name || ""}\n\nรหัสผ่านของบัญชีคุณเพิ่งถูกเปลี่ยน หากเป็นคุณ ไม่ต้องทำอะไร หากไม่ใช่ กรุณารีเซ็ตรหัสผ่านทันทีที่ ${baseUrl()}/forgot-password`,
        html: wrap(
            "รหัสผ่านของคุณถูกเปลี่ยนแล้ว",
            `<p>สวัสดี ${esc(name)}</p><p>รหัสผ่านของบัญชีคุณเพิ่งถูกเปลี่ยน อุปกรณ์ที่เข้าสู่ระบบไว้ก่อนหน้านี้ถูกออกจากระบบแล้ว</p>
<p>หากเป็นคุณ ไม่ต้องทำอะไร หากไม่ใช่ กรุณารีเซ็ตรหัสผ่านทันที</p>${button(`${baseUrl()}/forgot-password`, "รีเซ็ตรหัสผ่าน")}`
        ),
    });

// ส่งให้เจ้าของบัญชีเมื่อมีคนพยายามสมัครซ้ำด้วยอีเมลนี้ (หน้าเว็บแสดงผลเหมือนสมัครสำเร็จ จึงต้องแจ้งทางอีเมลแทน)
export const sendAccountExistsEmail = ({ to }) => {
    if (!allow(`exists:${to}`, 60 * 60 * 1000)) return Promise.resolve(false);
    return sendMail({
        to,
        subject: `มีการสมัครสมาชิกด้วยอีเมลของคุณ - ${appName()}`,
        text: `มีการสมัครสมาชิกด้วยอีเมลนี้ แต่คุณมีบัญชีอยู่แล้ว เข้าสู่ระบบได้ที่ ${baseUrl()}/login หากลืมรหัสผ่านให้รีเซ็ตที่ ${baseUrl()}/forgot-password หากไม่ใช่คุณ ไม่ต้องทำอะไร`,
        html: wrap(
            "คุณมีบัญชีอยู่แล้ว",
            `<p>มีการสมัครสมาชิกด้วยอีเมลนี้ แต่คุณมีบัญชีอยู่แล้ว</p>${button(`${baseUrl()}/login`, "เข้าสู่ระบบ")}
<p style="font-size:13px;color:#6b7280">ลืมรหัสผ่าน? <a href="${baseUrl()}/forgot-password">รีเซ็ตรหัสผ่าน</a><br>หากไม่ใช่คุณ ไม่ต้องทำอะไร</p>`
        ),
    });
};

/* ---------------- อีเมลแจ้งความคืบหน้าคำสั่งซื้อ ---------------- */
const baht = (n) => `฿${Number(n).toLocaleString("th-TH", { maximumFractionDigits: 2 })}`;

const orderTable = (order, items) => {
    const rows = items
        .map((it) => `<tr><td style="padding:6px 0">${esc(it.product_name)} × ${Number(it.quantity)}</td><td style="padding:6px 0;text-align:right">${baht(it.line_total)}</td></tr>`)
        .join("");
    return `<table style="width:100%;border-collapse:collapse;font-size:14px;margin:14px 0;border-top:1px solid #eee">${rows}
<tr><td style="padding:6px 0;color:#6b7280">ค่าจัดส่ง</td><td style="padding:6px 0;text-align:right">${Number(order.shipping_fee) === 0 ? "ฟรี" : baht(order.shipping_fee)}</td></tr>
<tr><td style="padding:8px 0;border-top:1px solid #eee;font-weight:700">รวมทั้งสิ้น</td><td style="padding:8px 0;border-top:1px solid #eee;text-align:right;font-weight:700">${baht(order.total)}</td></tr></table>`;
};

// kind: "paid" | "shipped" | "cancelled"   (ข้อความที่มาจากผู้ใช้/พนักงานผ่าน esc() ทุกจุด)
export const sendOrderEmail = ({ to, name, kind, order, items, extra = {} }) => {
    const link = `${baseUrl()}/orders/${order.id}`;
    const no = esc(order.order_no);

    const cfg = {
        paid: {
            subject: `ชำระเงินสำเร็จ ${order.order_no} - ${appName()}`,
            title: "ชำระเงินสำเร็จ",
            html: `เราได้รับการชำระเงินสำหรับคำสั่งซื้อ <b>${no}</b> แล้ว ทีมงานกำลังเตรียมสินค้าของคุณ`,
            text: `เราได้รับการชำระเงินสำหรับคำสั่งซื้อ ${order.order_no} แล้ว ทีมงานกำลังเตรียมสินค้าของคุณ`,
        },
        shipped: {
            subject: `จัดส่งแล้ว ${order.order_no} - ${appName()}`,
            title: "สินค้าของคุณถูกจัดส่งแล้ว",
            html: `คำสั่งซื้อ <b>${no}</b> ถูกส่งแล้วโดย <b>${esc(order.carrier)}</b><br>เลขพัสดุ: <b>${esc(order.tracking_no)}</b>`,
            text: `คำสั่งซื้อ ${order.order_no} ถูกส่งแล้วโดย ${order.carrier} เลขพัสดุ: ${order.tracking_no}`,
        },
        cancelled: {
            subject: `ยกเลิกคำสั่งซื้อ ${order.order_no} - ${appName()}`,
            title: "คำสั่งซื้อถูกยกเลิก",
            html: `คำสั่งซื้อ <b>${no}</b> ถูกยกเลิกแล้ว${extra.reason ? `<br>เหตุผล: ${esc(extra.reason)}` : ""}${
                extra.refunded ? "<br><b>เราคืนเงินเต็มจำนวนให้คุณแล้ว</b> ระยะเวลาที่เงินเข้าบัญชีขึ้นอยู่กับธนาคารผู้ออกบัตรของคุณ" : ""
            }`,
            text: `คำสั่งซื้อ ${order.order_no} ถูกยกเลิกแล้ว${extra.reason ? ` เหตุผล: ${extra.reason}` : ""}${
                extra.refunded ? " เราคืนเงินเต็มจำนวนให้คุณแล้ว ระยะเวลาที่เงินเข้าบัญชีขึ้นอยู่กับธนาคารผู้ออกบัตรของคุณ" : ""
            }`,
        },
    }[kind];
    if (!cfg) return Promise.resolve(false);

    return sendMail({
        to,
        subject: cfg.subject,
        text: `สวัสดี ${name || ""}\n\n${cfg.text}\n\nดูรายละเอียด: ${link}`,
        html: wrap(cfg.title, `<p>สวัสดี ${esc(name)}</p><p style="line-height:1.7">${cfg.html}</p>${orderTable(order, items)}${button(link, "ดูคำสั่งซื้อ")}`),
    });
};