import supabase from "../config/supabase.js";
import { logAudit } from "../utils/audit.js";
import { attachProductMeta } from "../utils/productData.js";
import { detectImage, uploadProductImage, removeFromStorage } from "../utils/Storage.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COLS = "id, category_id, name, description, price, stock_qty, weight_grams, video_url, is_active, created_by, created_at, updated_at";
const MAX_IMAGES = 8;
const LOW_STOCK = 10;

const bad = (res, message) => res.status(400).json({ success: false, message });
const notFound = (res) => res.status(404).json({ success: false, message: "ไม่พบสินค้า" });
const fail = (res, tag, e) => {
    console.error(tag, e.message);
    return res.status(500).json({ success: false, message: "เกิดข้อผิดพลาด กรุณาลองใหม่ภายหลัง" });
};
const clampInt = (v, min, max, d) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
};
const toNum = (v) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN);

// รับเฉพาะฟิลด์ที่อนุญาต (กัน mass assignment) และตรวจทุกค่า
function parseProduct(b, partial) {
    const out = {};
    const has = (k) => Object.prototype.hasOwnProperty.call(b, k);

    if (!partial || has("name")) {
        const v = typeof b.name === "string" ? b.name.trim() : "";
        if (v.length < 1 || v.length > 150) return { error: "ชื่อสินค้าต้องยาว 1–150 ตัวอักษร" };
        out.name = v;
    }
    if (has("description")) {
        if (b.description !== null && typeof b.description !== "string") return { error: "คำอธิบายไม่ถูกต้อง" };
        const v = (b.description ?? "").trim();
        if (v.length > 5000) return { error: "คำอธิบายยาวเกิน 5,000 ตัวอักษร" };
        out.description = v || null;
    }
    if (!partial || has("price")) {
        const n = toNum(b.price);
        if (!Number.isFinite(n) || n < 0 || n > 1_000_000) return { error: "ราคาไม่ถูกต้อง" };
        out.price = Math.round(n * 100) / 100;
    }
    if (has("stock_qty") || !partial) {
        const n = has("stock_qty") ? toNum(b.stock_qty) : 0;
        if (!Number.isInteger(n) || n < 0 || n > 1_000_000) return { error: "จำนวนสต็อกต้องเป็นจำนวนเต็มตั้งแต่ 0" };
        out.stock_qty = n;
    }
    if (has("weight_grams")) {
        if (b.weight_grams === null || b.weight_grams === "") out.weight_grams = null;
        else {
            const n = toNum(b.weight_grams);
            if (!Number.isInteger(n) || n < 0 || n > 1_000_000) return { error: "น้ำหนักต้องเป็นจำนวนเต็ม (กรัม)" };
            out.weight_grams = n;
        }
    }
    if (has("video_url")) {
        if (b.video_url === null || b.video_url === "") out.video_url = null;
        else {
            let u;
            try { u = new URL(String(b.video_url)); } catch { return { error: "ลิงก์วิดีโอไม่ถูกต้อง" }; }
            if (u.protocol !== "https:" || u.username || u.password || String(b.video_url).length > 500)
                return { error: "ลิงก์วิดีโอต้องขึ้นต้นด้วย https:// และไม่ยาวเกิน 500 ตัวอักษร" };
            out.video_url = u.toString();
        }
    }
    if (has("category_id")) {
        if (b.category_id === null || b.category_id === "") out.category_id = null;
        else if (typeof b.category_id === "string" && UUID_RE.test(b.category_id)) out.category_id = b.category_id;
        else return { error: "หมวดหมู่ไม่ถูกต้อง" };
    }
    if (has("is_active")) {
        if (typeof b.is_active !== "boolean") return { error: "สถานะไม่ถูกต้อง" };
        out.is_active = b.is_active;
    }
    return { values: out };
}

const categoryExists = async (id) => {
    if (!id) return true;
    const { data, error } = await supabase.from("categories").select("id, is_active").eq("id", id).maybeSingle();
    if (error) throw error;
    return !!data && data.is_active !== false;
};

const findProduct = async (id) => {
    const { data, error } = await supabase.from("products").select(COLS).eq("id", id).maybeSingle();
    if (error) throw error;
    return data;
};

export const listCategories = async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("categories")
            .select("id, name, is_active, sort_order")
            .order("sort_order", { ascending: true })
            .order("name", { ascending: true });
        if (error) throw error;
        res.json({ categories: data });
    } catch (e) {
        fail(res, "product.listCategories", e);
    }
};

export const listProducts = async (req, res) => {
    try {
        const page = clampInt(req.query.page, 1, 10000, 1);
        const size = clampInt(req.query.pageSize, 5, 50, 20);
        let q = supabase.from("products").select(COLS, { count: "exact" });

        const search = typeof req.query.q === "string" ? req.query.q.replace(/[^\p{L}\p{N}\s.+-]/gu, "").trim().slice(0, 50) : "";
        if (search) q = q.ilike("name", `%${search}%`);
        if (typeof req.query.category === "string" && UUID_RE.test(req.query.category)) q = q.eq("category_id", req.query.category);
        if (req.query.status === "active") q = q.eq("is_active", true);
        if (req.query.status === "inactive") q = q.eq("is_active", false);
        if (req.query.stock === "out") q = q.eq("stock_qty", 0);
        if (req.query.stock === "low") q = q.gt("stock_qty", 0).lte("stock_qty", LOW_STOCK);

        const from = (page - 1) * size;
        const { data, count, error } = await q.order("created_at", { ascending: false }).range(from, from + size - 1);
        if (error) throw error;
        res.json({ products: await attachProductMeta(data), total: count ?? 0, page, pageSize: size, lowStock: LOW_STOCK });
    } catch (e) {
        fail(res, "product.list", e);
    }
};

export const getProduct = async (req, res) => {
    try {
        if (!UUID_RE.test(req.params.id)) return bad(res, "ข้อมูลไม่ถูกต้อง");
        const p = await findProduct(req.params.id);
        if (!p) return notFound(res);
        res.json({ product: (await attachProductMeta([p]))[0] });
    } catch (e) {
        fail(res, "product.get", e);
    }
};

export const createProduct = async (req, res) => {
    try {
        const { values, error: msg } = parseProduct(req.body || {}, false);
        if (msg) return bad(res, msg);
        if (!(await categoryExists(values.category_id))) return bad(res, "ไม่พบหมวดหมู่ที่เลือก");

        const { data, error } = await supabase
            .from("products")
            .insert({ is_active: true, ...values, created_by: req.user.id })
            .select(COLS)
            .single();
        if (error) throw error;

        await logAudit(req, "product.created", null, { product_id: data.id, name: data.name, price: data.price });
        res.status(201).json({ success: true, product: (await attachProductMeta([data]))[0] });
    } catch (e) {
        fail(res, "product.create", e);
    }
};

export const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        if (!UUID_RE.test(id)) return bad(res, "ข้อมูลไม่ถูกต้อง");
        const { values, error: msg } = parseProduct(req.body || {}, true);
        if (msg) return bad(res, msg);
        if (!Object.keys(values).length) return bad(res, "ไม่มีข้อมูลที่จะแก้ไข");

        const before = await findProduct(id);
        if (!before) return notFound(res);
        if ("category_id" in values && values.category_id !== before.category_id && !(await categoryExists(values.category_id))) return bad(res, "ไม่พบหมวดหมู่ที่เลือก");

        const { data, error } = await supabase
            .from("products")
            .update({ ...values, updated_at: new Date().toISOString() })
            .eq("id", id)
            .select(COLS);
        if (error) throw error;
        if (data?.length !== 1) return notFound(res);

        // บันทึกเฉพาะฟิลด์ที่เปลี่ยนจริง (ไม่เก็บข้อความยาวอย่างคำอธิบาย)
        const track = ["name", "price", "stock_qty", "weight_grams", "category_id", "is_active", "video_url"];
        const changes = {};
        for (const k of track) if (k in values && values[k] !== before[k]) changes[k] = k === "video_url" ? "changed" : [before[k], values[k]];
        const keys = Object.keys(changes);
        let action = "product.updated";
        if (keys.length === 1 && keys[0] === "is_active") action = values.is_active ? "product.activated" : "product.deactivated";
        if (keys.length || "description" in values) await logAudit(req, action, null, { product_id: id, name: data[0].name, changes });

        res.json({ success: true, product: (await attachProductMeta([data[0]]))[0] });
    } catch (e) {
        fail(res, "product.update", e);
    }
};

/* ---------------- รูปสินค้า ---------------- */
export const addImage = async (req, res) => {
    let uploaded = null;
    try {
        const { id } = req.params;
        if (!UUID_RE.test(id)) return bad(res, "ข้อมูลไม่ถูกต้อง");
        const product = await findProduct(id);
        if (!product) return notFound(res);

        const kind = detectImage(req.file?.buffer);
        if (!kind) return bad(res, "รองรับเฉพาะไฟล์ JPG, PNG หรือ WebP");

        const { data: existing, error: cErr } = await supabase.from("product_images").select("id, sort_order").eq("product_id", id);
        if (cErr) throw cErr;
        if (existing.length >= MAX_IMAGES) return bad(res, `อัปโหลดได้สูงสุด ${MAX_IMAGES} รูปต่อสินค้า`);

        uploaded = await uploadProductImage(id, req.file.buffer, kind);
        const nextSort = existing.reduce((m, r) => Math.max(m, r.sort_order ?? 0), 0) + 1;
        const { data, error } = await supabase
            .from("product_images")
            .insert({ product_id: id, url: uploaded.url, storage_path: uploaded.path, sort_order: nextSort, is_primary: existing.length === 0 })
            .select("id, product_id, url, sort_order, is_primary")
            .single();
        if (error) throw error;

        await logAudit(req, "product.image_added", null, { product_id: id, name: product.name });
        res.status(201).json({ success: true, image: data });
    } catch (e) {
        if (uploaded) await removeFromStorage(uploaded.path); // ย้อนกลับถ้าบันทึกฐานข้อมูลไม่สำเร็จ
        fail(res, "product.addImage", e);
    }
};

export const setPrimaryImage = async (req, res) => {
    try {
        const { id, imageId } = req.params;
        if (!UUID_RE.test(id) || !UUID_RE.test(imageId)) return bad(res, "ข้อมูลไม่ถูกต้อง");
        const { data: img, error } = await supabase.from("product_images").select("id").eq("id", imageId).eq("product_id", id).maybeSingle();
        if (error) throw error;
        if (!img) return res.status(404).json({ success: false, message: "ไม่พบรูปภาพ" });

        const off = await supabase.from("product_images").update({ is_primary: false }).eq("product_id", id);
        if (off.error) throw off.error;
        const on = await supabase.from("product_images").update({ is_primary: true }).eq("id", imageId).eq("product_id", id);
        if (on.error) throw on.error;

        const product = await findProduct(id);
        await logAudit(req, "product.image_primary", null, { product_id: id, name: product?.name });
        res.json({ success: true });
    } catch (e) {
        fail(res, "product.setPrimary", e);
    }
};

export const deleteImage = async (req, res) => {
    try {
        const { id, imageId } = req.params;
        if (!UUID_RE.test(id) || !UUID_RE.test(imageId)) return bad(res, "ข้อมูลไม่ถูกต้อง");
        const { data: img, error } = await supabase
            .from("product_images").select("id, storage_path, is_primary").eq("id", imageId).eq("product_id", id).maybeSingle();
        if (error) throw error;
        if (!img) return res.status(404).json({ success: false, message: "ไม่พบรูปภาพ" });

        const del = await supabase.from("product_images").delete().eq("id", imageId).eq("product_id", id);
        if (del.error) throw del.error;
        await removeFromStorage(img.storage_path);

        if (img.is_primary) {
            const { data: rest } = await supabase.from("product_images").select("id").eq("product_id", id).order("sort_order", { ascending: true }).limit(1);
            if (rest?.[0]) await supabase.from("product_images").update({ is_primary: true }).eq("id", rest[0].id);
        }
        const product = await findProduct(id);
        await logAudit(req, "product.image_removed", null, { product_id: id, name: product?.name });
        res.json({ success: true });
    } catch (e) {
        fail(res, "product.deleteImage", e);
    }
};