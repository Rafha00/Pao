import supabase from "../config/supabase.js";
import { attachProductMeta } from "../utils/productData.js";
import { shippingFee } from "../utils/shipping.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const MAX_QTY = 50;

const bad = (res, message) => res.status(400).json({ success: false, message });
const fail = (res, tag, e) => {
    console.error(tag, e.message);
    return res.status(500).json({ success: false, message: "เกิดข้อผิดพลาด กรุณาลองใหม่ภายหลัง" });
};
const round2 = (n) => Math.round(n * 100) / 100;
const emptyCart = () => ({ items: [], subtotal: 0, shipping_fee: 0, total: 0, has_problem: false, max_qty: MAX_QTY });

const findCartId = async (userId) => {
    const { data, error } = await supabase.from("carts").select("id").eq("user_id", userId).maybeSingle();
    if (error) throw error;
    return data?.id ?? null;
};

async function getOrCreateCartId(userId) {
    const existing = await findCartId(userId);
    if (existing) return existing;
    const ins = await supabase.from("carts").insert({ user_id: userId }).select("id").single();
    if (ins.error) {
        if (ins.error.code === "23505") return findCartId(userId); // สร้างพร้อมกัน
        throw ins.error;
    }
    return ins.data.id;
}

// ราคา/สต็อกอ่านจากฐานข้อมูลทุกครั้ง ไม่เชื่อค่าจากหน้าเว็บ
async function buildCart(cartId) {
    if (!cartId) return emptyCart();
    const { data: rows, error } = await supabase.from("cart_items").select("product_id, quantity").eq("cart_id", cartId);
    if (error) throw error;
    if (!rows.length) return emptyCart();

    const { data: prods, error: pe } = await supabase
        .from("products").select("id, category_id, name, price, stock_qty, is_active").in("id", rows.map((r) => r.product_id));
    if (pe) throw pe;
    const byId = new Map((await attachProductMeta(prods)).map((p) => [p.id, p]));

    let subtotal = 0;
    let hasProblem = false;
    const items = rows.map((r) => {
        const p = byId.get(r.product_id);
        if (!p) {
            hasProblem = true;
            return { product_id: r.product_id, name: "สินค้าไม่พร้อมจำหน่าย", price: 0, quantity: r.quantity, line_total: 0, image: null, max_qty: 0, problem: "unavailable" };
        }
        let problem = null;
        if (!p.is_active) problem = "unavailable";
        else if (p.stock_qty <= 0) problem = "out_of_stock";
        else if (r.quantity > p.stock_qty) problem = "exceeds_stock";
        const line = round2(p.price * r.quantity);
        if (problem) hasProblem = true;
        else subtotal += line;
        return {
            product_id: p.id, name: p.name, price: p.price, quantity: r.quantity, line_total: line,
            image: p.primary_image, max_qty: Math.min(p.stock_qty, MAX_QTY), problem,
        };
    });
    items.sort((a, b) => a.name.localeCompare(b.name, "th"));
    subtotal = round2(subtotal);
    const fee = subtotal > 0 ? shippingFee(subtotal) : 0;
    return { items, subtotal, shipping_fee: fee, total: round2(subtotal + fee), has_problem: hasProblem, max_qty: MAX_QTY };
}

const checkQty = (q) => Number.isInteger(q) && q >= 1 && q <= MAX_QTY;

const loadProduct = async (id) => {
    const { data, error } = await supabase.from("products").select("id, is_active, stock_qty").eq("id", id).maybeSingle();
    if (error) throw error;
    return data && data.is_active ? data : null;
};
const stockError = (res, stock) =>
    res.status(409).json({ success: false, code: "INSUFFICIENT_STOCK", message: stock > 0 ? `สินค้ามีไม่พอ (เหลือ ${stock} ชิ้น)` : "สินค้าหมดชั่วคราว" });

export const getCart = async (req, res) => {
    try {
        res.json(await buildCart(await findCartId(req.user.id)));
    } catch (e) {
        fail(res, "cart.get", e);
    }
};

export const addItem = async (req, res) => {
    try {
        const { product_id, quantity } = req.body || {};
        if (typeof product_id !== "string" || !UUID_RE.test(product_id) || !checkQty(quantity)) return bad(res, "ข้อมูลไม่ถูกต้อง");

        const product = await loadProduct(product_id);
        if (!product) return res.status(404).json({ success: false, message: "ไม่พบสินค้า" });

        const cartId = await getOrCreateCartId(req.user.id);
        const { data: existing, error } = await supabase
            .from("cart_items").select("quantity").eq("cart_id", cartId).eq("product_id", product_id).maybeSingle();
        if (error) throw error;

        const next = (existing?.quantity ?? 0) + quantity;
        if (next > MAX_QTY) return bad(res, `สั่งได้สูงสุด ${MAX_QTY} ชิ้นต่อรายการ`);
        if (next > product.stock_qty) return stockError(res, product.stock_qty);

        const up = await supabase.from("cart_items").upsert({ cart_id: cartId, product_id, quantity: next }, { onConflict: "cart_id,product_id" });
        if (up.error) throw up.error;
        await supabase.from("carts").update({ updated_at: new Date().toISOString() }).eq("id", cartId);
        res.json(await buildCart(cartId));
    } catch (e) {
        fail(res, "cart.add", e);
    }
};

export const setQuantity = async (req, res) => {
    try {
        const { productId } = req.params;
        const { quantity } = req.body || {};
        if (!UUID_RE.test(productId) || !checkQty(quantity)) return bad(res, "ข้อมูลไม่ถูกต้อง");

        const cartId = await findCartId(req.user.id);
        if (!cartId) return res.status(404).json({ success: false, message: "ไม่พบสินค้าในตะกร้า" });
        const product = await loadProduct(productId);
        if (!product) return res.status(404).json({ success: false, message: "สินค้าไม่พร้อมจำหน่าย" });
        if (quantity > product.stock_qty) return stockError(res, product.stock_qty);

        const { data, error } = await supabase
            .from("cart_items").update({ quantity }).eq("cart_id", cartId).eq("product_id", productId).select("id");
        if (error) throw error;
        if (data?.length !== 1) return res.status(404).json({ success: false, message: "ไม่พบสินค้าในตะกร้า" });
        await supabase.from("carts").update({ updated_at: new Date().toISOString() }).eq("id", cartId);
        res.json(await buildCart(cartId));
    } catch (e) {
        fail(res, "cart.setQty", e);
    }
};

export const removeItem = async (req, res) => {
    try {
        const { productId } = req.params;
        if (!UUID_RE.test(productId)) return bad(res, "ข้อมูลไม่ถูกต้อง");
        const cartId = await findCartId(req.user.id);
        if (cartId) {
            const { error } = await supabase.from("cart_items").delete().eq("cart_id", cartId).eq("product_id", productId);
            if (error) throw error;
            await supabase.from("carts").update({ updated_at: new Date().toISOString() }).eq("id", cartId);
        }
        res.json(await buildCart(cartId));
    } catch (e) {
        fail(res, "cart.remove", e);
    }
};