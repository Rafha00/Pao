import supabase from "../config/supabase.js";

// แนบรูปและชื่อหมวดหมู่ให้สินค้า โดยไม่พึ่ง foreign key (ดึงแยกแล้วจับคู่ในโค้ด)
export async function attachProductMeta(products) {
    if (!products.length) return [];
    const ids = products.map((p) => p.id);
    const catIds = [...new Set(products.map((p) => p.category_id).filter(Boolean))];

    const [imgRes, catRes] = await Promise.all([
        supabase.from("product_images").select("id, product_id, url, sort_order, is_primary").in("product_id", ids).order("sort_order", { ascending: true }),
        catIds.length ? supabase.from("categories").select("id, name").in("id", catIds) : Promise.resolve({ data: [], error: null }),
    ]);
    if (imgRes.error) throw imgRes.error;
    if (catRes.error) throw catRes.error;

    const imagesBy = new Map();
    for (const im of imgRes.data) {
        if (!imagesBy.has(im.product_id)) imagesBy.set(im.product_id, []);
        imagesBy.get(im.product_id).push(im);
    }
    const catBy = new Map(catRes.data.map((c) => [c.id, c]));

    return products.map((p) => {
        const images = imagesBy.get(p.id) || [];
        return {
            ...p,
            category: catBy.get(p.category_id) ? { id: p.category_id, name: catBy.get(p.category_id).name } : null,
            images,
            primary_image: (images.find((i) => i.is_primary) || images[0])?.url ?? null,
        };
    });
}