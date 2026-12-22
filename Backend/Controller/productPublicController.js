import supabase from "../config/supabase.js";
import { attachProductMeta } from "../utils/productData.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// ฟิลด์ที่เปิดเผยสู่สาธารณะ: ไม่มี created_by, จำนวนสต็อกจริง, น้ำหนัก
const COLS = "id, category_id, name, description, price, stock_qty, video_url, created_at";

const clampInt = (v, min, max, d) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
};
const publicShape = (p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    price: p.price,
    in_stock: p.stock_qty > 0,
    video_url: p.video_url,
    category: p.category,
    images: p.images.map(({ id, url, sort_order, is_primary }) => ({ id, url, sort_order, is_primary })),
    primary_image: p.primary_image,
});
const fail = (res, tag, e) => {
    console.error(tag, e.message);
    return res.status(500).json({ message: "เกิดข้อผิดพลาด กรุณาลองใหม่ภายหลัง" });
};

export const listCategories = async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("categories")
            .select("id, name, slug, image_url")
            .eq("is_active", true)
            .order("sort_order", { ascending: true })
            .order("name", { ascending: true });
        if (error) throw error;
        res.set("Cache-Control", "public, max-age=60");
        res.json({ categories: data });
    } catch (e) {
        fail(res, "public.categories", e);
    }
};

export const listProducts = async (req, res) => {
    try {
        // ================= PAGINATION =================

        const page = clampInt(req.query.page, 1, 10000, 1);
        const size = clampInt(req.query.pageSize, 4, 24, 12);

        // ================= BASE QUERY =================

        let q = supabase
            .from("products")
            .select(COLS, { count: "exact" })
            .eq("is_active", true);

        // ================= SEARCH =================

        const search =
            typeof req.query.q === "string"
                ? req.query.q
                    .replace(/[^\p{L}\p{N}\s.+-]/gu, "")
                    .trim()
                    .slice(0, 50)
                : "";

        if (search) {
            q = q.ilike("name", `%${search}%`);
        }

        // ================= CATEGORY FILTER =================

        if (
            typeof req.query.category === "string" &&
            UUID_RE.test(req.query.category)
        ) {
            q = q.eq("category_id", req.query.category);
        }

        // ================= SORT BY =================

        const sortBy =
            typeof req.query.sortBy === "string"
                ? req.query.sortBy
                : "newest";

        const sortOptions = {
            newest: {
                column: "created_at",
                ascending: false,
            },

            price_asc: {
                column: "price",
                ascending: true,
            },

            price_desc: {
                column: "price",
                ascending: false,
            },
        };

        // Invalid sortBy falls back to newest

        const sort = sortOptions[sortBy] || sortOptions.newest;

        // ================= PAGINATION RANGE =================

        const from = (page - 1) * size;
        const to = from + size - 1;

        // ================= EXECUTE QUERY =================

        const { data, count, error } = await q
            .order(sort.column, {
                ascending: sort.ascending,
            })
            .order("id", {
                ascending: true,
            })
            .range(from, to);

        if (error) throw error;

        // ================= PRODUCT META =================

        const items = (await attachProductMeta(data)).map(publicShape);

        // ================= RESPONSE =================

        res.set("Cache-Control", "public, max-age=30");

        res.json({
            products: items,
            total: count ?? 0,
            page,
            pageSize: size,
        });

    } catch (e) {
        fail(res, "public.list", e);
    }
};

export const getProduct = async (req, res) => {
    try {
        if (!UUID_RE.test(req.params.id)) return res.status(404).json({ message: "ไม่พบสินค้า" });
        const { data, error } = await supabase.from("products").select(COLS).eq("id", req.params.id).eq("is_active", true).maybeSingle();
        if (error) throw error;
        if (!data) return res.status(404).json({ message: "ไม่พบสินค้า" });
        res.set("Cache-Control", "public, max-age=30");
        res.json({ product: publicShape((await attachProductMeta([data]))[0]) });
    } catch (e) {
        fail(res, "public.get", e);
    }
};