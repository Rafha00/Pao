import supabase from "../config/supabase.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COLS = "id, recipient_name, phone, address_line, subdistrict, district, province, postal_code, is_default, created_at";
const MAX_ADDRESSES = 10;
const TEXT_FIELDS = {
    recipient_name: ["ชื่อผู้รับ", 100], address_line: ["ที่อยู่", 200],
    subdistrict: ["ตำบล/แขวง", 100], district: ["อำเภอ/เขต", 100], province: ["จังหวัด", 100],
};

const bad = (res, message) => res.status(400).json({ success: false, message });
const fail = (res, tag, e) => {
    console.error(tag, e.message);
    return res.status(500).json({ success: false, message: "เกิดข้อผิดพลาด กรุณาลองใหม่ภายหลัง" });
};

// รับเฉพาะฟิลด์ที่อนุญาต (กัน mass assignment: ห้ามรับ user_id / id จากหน้าเว็บ)
function parseAddress(b, partial) {
    const out = {};
    const has = (k) => Object.prototype.hasOwnProperty.call(b, k);
    for (const [k, [label, max]] of Object.entries(TEXT_FIELDS)) {
        if (!partial || has(k)) {
            const v = typeof b[k] === "string" ? b[k].trim().replace(/\s+/g, " ") : "";
            if (!v || v.length > max) return { error: `กรุณากรอก${label}ให้ถูกต้อง` };
            out[k] = v;
        }
    }
    if (!partial || has("phone")) {
        const v = typeof b.phone === "string" ? b.phone.replace(/[\s-]/g, "") : "";
        if (!/^0\d{9}$/.test(v)) return { error: "เบอร์โทรศัพท์ต้องเป็นตัวเลข 10 หลัก" };
        out.phone = v;
    }
    if (!partial || has("postal_code")) {
        const v = typeof b.postal_code === "string" ? b.postal_code.trim() : "";
        if (!/^\d{5}$/.test(v)) return { error: "รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก" };
        out.postal_code = v;
    }
    if (has("is_default")) {
        if (typeof b.is_default !== "boolean") return { error: "ข้อมูลไม่ถูกต้อง" };
        out.is_default = b.is_default;
    }
    return { values: out };
}

const unsetDefaults = async (userId, exceptId = null) => {
    let q = supabase.from("addresses").update({ is_default: false }).eq("user_id", userId).eq("is_default", true);
    if (exceptId) q = q.neq("id", exceptId);
    const { error } = await q;
    if (error) throw error;
};

export const listAddresses = async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("addresses").select(COLS).eq("user_id", req.user.id)
            .order("is_default", { ascending: false }).order("created_at", { ascending: false });
        if (error) throw error;
        res.json({ addresses: data });
    } catch (e) {
        fail(res, "address.list", e);
    }
};

export const createAddress = async (req, res) => {
    try {
        const { values, error: msg } = parseAddress(req.body || {}, false);
        if (msg) return bad(res, msg);

        const { count, error: cErr } = await supabase
            .from("addresses").select("id", { count: "exact", head: true }).eq("user_id", req.user.id);
        if (cErr) throw cErr;
        if ((count ?? 0) >= MAX_ADDRESSES) return bad(res, `บันทึกที่อยู่ได้สูงสุด ${MAX_ADDRESSES} รายการ`);

        const makeDefault = values.is_default === true || (count ?? 0) === 0;
        if (makeDefault && (count ?? 0) > 0) await unsetDefaults(req.user.id);

        const { data, error } = await supabase
            .from("addresses").insert({ ...values, is_default: makeDefault, user_id: req.user.id }).select(COLS).single();
        if (error) throw error;
        res.status(201).json({ success: true, address: data });
    } catch (e) {
        fail(res, "address.create", e);
    }
};

export const updateAddress = async (req, res) => {
    try {
        const { id } = req.params;
        if (!UUID_RE.test(id)) return bad(res, "ข้อมูลไม่ถูกต้อง");
        const { values, error: msg } = parseAddress(req.body || {}, true);
        if (msg) return bad(res, msg);
        if (!Object.keys(values).length) return bad(res, "ไม่มีข้อมูลที่จะแก้ไข");

        if (values.is_default === true) await unsetDefaults(req.user.id, id);
        const { data, error } = await supabase
            .from("addresses").update(values).eq("id", id).eq("user_id", req.user.id).select(COLS); // กรอง user_id ทุกครั้ง กัน IDOR
        if (error) throw error;
        if (data?.length !== 1) return res.status(404).json({ success: false, message: "ไม่พบที่อยู่" });
        res.json({ success: true, address: data[0] });
    } catch (e) {
        fail(res, "address.update", e);
    }
};

export const deleteAddress = async (req, res) => {
    try {
        const { id } = req.params;
        if (!UUID_RE.test(id)) return bad(res, "ข้อมูลไม่ถูกต้อง");
        const { data: addr, error } = await supabase
            .from("addresses").select("id, is_default").eq("id", id).eq("user_id", req.user.id).maybeSingle();
        if (error) throw error;
        if (!addr) return res.status(404).json({ success: false, message: "ไม่พบที่อยู่" });

        const del = await supabase.from("addresses").delete().eq("id", id).eq("user_id", req.user.id);
        if (del.error) throw del.error;

        if (addr.is_default) {
            const { data: rest } = await supabase
                .from("addresses").select("id").eq("user_id", req.user.id).order("created_at", { ascending: false }).limit(1);
            if (rest?.[0]) await supabase.from("addresses").update({ is_default: true }).eq("id", rest[0].id).eq("user_id", req.user.id);
        }
        res.json({ success: true });
    } catch (e) {
        fail(res, "address.delete", e);
    }
};