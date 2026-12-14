import crypto from "crypto";
import supabase from "../config/supabase.js";

const bucket = () => process.env.PRODUCT_IMAGE_BUCKET || "product-images";

// ตรวจชนิดไฟล์จากไบต์แรกของไฟล์จริง ไม่เชื่อ mimetype/นามสกุลที่ผู้ใช้ส่งมา (SVG ไม่รับ เพราะฝังสคริปต์ได้)
export function detectImage(buf) {
    if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
    if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: "png", type: "image/png" };
    if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return { ext: "webp", type: "image/webp" };
    return null;
}

export async function uploadProductImage(productId, buf, kind) {
    const path = `products/${productId}/${crypto.randomUUID()}.${kind.ext}`; // ชื่อไฟล์สุ่ม ไม่ใช้ชื่อจากผู้ใช้
    const { error } = await supabase.storage.from(bucket()).upload(path, buf, {
        contentType: kind.type,
        upsert: false,
        cacheControl: "31536000",
    });
    if (error) throw error;
    const { data } = supabase.storage.from(bucket()).getPublicUrl(path);
    return { path, url: data.publicUrl };
}

export async function removeFromStorage(path) {
    if (!path) return;
    const { error } = await supabase.storage.from(bucket()).remove([path]);
    if (error) console.error("storage remove:", error.message);
}