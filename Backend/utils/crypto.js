// เข้ารหัส mfa_secret ด้วย AES-256-GCM ก่อนเก็บลง DB
// สร้าง key: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
import crypto from "crypto";

// อ่าน key ตอนเรียกใช้ (ไม่ใช่ตอน import) เพื่อให้ dotenv โหลดก่อนเสมอ
const getKey = () => {
    const key = Buffer.from(process.env.MFA_ENC_KEY || "", "hex");
    if (key.length !== 32) throw new Error("MFA_ENC_KEY ต้องเป็น hex 64 ตัวอักษร (32 bytes)");
    return key;
};

export const encrypt = (plain) => {
    const iv = crypto.randomBytes(12);
    const c = crypto.createCipheriv("aes-256-gcm", getKey(), iv);
    const enc = Buffer.concat([c.update(plain, "utf8"), c.final()]);
    return [iv, c.getAuthTag(), enc].map((b) => b.toString("base64")).join(".");
};

export const decrypt = (payload) => {
    const [iv, tag, enc] = payload.split(".").map((s) => Buffer.from(s, "base64"));
    const d = crypto.createDecipheriv("aes-256-gcm", getKey(), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(enc), d.final()]).toString("utf8");
};

export const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");