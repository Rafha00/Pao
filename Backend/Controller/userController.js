import supabase from "../config/supabase.js";

// =====================================
// GET MY PROFILE
// =====================================

export const getMyProfile = async (req, res) => {
    try {
        const { data: user, error } = await supabase
            .from("users")
            .select(`
                id,
                email,
                full_name,
                phone,
                role,
                is_active,
                mfa_enabled,
                created_at,
                updated_at
            `)
            .eq("id", req.user.id)
            .single();

        if (error) throw error;

        return res.status(200).json({
            success: true,
            user
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "ไม่สามารถดึงข้อมูล Profile ได้"
        });
    }
};


// =====================================
// UPDATE MY PROFILE
// =====================================

export const updateMyProfile = async (req, res) => {
    try {
        const { full_name, phone } = req.body;

        const updates = {};

        if (full_name !== undefined) {
            if (
                typeof full_name !== "string" ||
                !full_name.trim() ||
                full_name.trim().length > 150
            ) {
                return res.status(400).json({
                    success: false,
                    message: "ชื่อไม่ถูกต้อง"
                });
            }

            updates.full_name = full_name.trim();
        }

        if (phone !== undefined) {
            updates.phone = phone?.trim() || null;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "ไม่มีข้อมูลที่ต้องการแก้ไข"
            });
        }

        updates.updated_at = new Date().toISOString();

        const { data: user, error } = await supabase
            .from("users")
            .update(updates)
            .eq("id", req.user.id)
            .is("deleted_at", null)
            .select(`
                id,
                email,
                full_name,
                phone,
                role,
                updated_at
            `)
            .single();

        if (error) throw error;

        return res.status(200).json({
            success: true,
            message: "แก้ไข Profile สำเร็จ",
            user
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "ไม่สามารถแก้ไข Profile ได้"
        });
    }
};


// =====================================
// GET ALL USERS
// =====================================

export const getAllUsers = async (req, res) => {
    try {
        const { data: users, error } = await supabase
            .from("users")
            .select(`
                id,
                email,
                full_name,
                phone,
                role,
                is_active,
                mfa_enabled,
                failed_login_count,
                locked_until,
                created_at,
                updated_at
            `)
            .is("deleted_at", null)
            .order("created_at", {
                ascending: false
            });

        if (error) throw error;

        return res.status(200).json({
            success: true,
            total: users.length,
            users
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "ไม่สามารถดึงรายชื่อสมาชิกได้"
        });
    }
};


// =====================================
// GET USER BY ID
// =====================================

export const getUserById = async (req, res) => {
    try {
        const { id } = req.params;

        const { data: user, error } = await supabase
            .from("users")
            .select(`
                id,
                email,
                full_name,
                phone,
                role,
                is_active,
                mfa_enabled,
                created_at,
                updated_at
            `)
            .eq("id", id)
            .is("deleted_at", null)
            .maybeSingle();

        if (error) throw error;

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "ไม่พบสมาชิก"
            });
        }

        return res.status(200).json({
            success: true,
            user
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "ไม่สามารถดึงข้อมูลสมาชิกได้"
        });
    }
};


// =====================================
// UPDATE USER
// =====================================

export const updateUser = async (req, res) => {
    try {
        const { id } = req.params;

        const { full_name, phone, is_active } = req.body;

        const updates = {};

        if (full_name !== undefined) {
            if (
                typeof full_name !== "string" ||
                !full_name.trim() ||
                full_name.trim().length > 150
            ) {
                return res.status(400).json({
                    success: false,
                    message: "ชื่อไม่ถูกต้อง"
                });
            }

            updates.full_name = full_name.trim();
        }

        if (phone !== undefined) {
            updates.phone = phone?.trim() || null;
        }

        if (is_active !== undefined) {
            if (typeof is_active !== "boolean") {
                return res.status(400).json({
                    success: false,
                    message: "is_active ต้องเป็น Boolean"
                });
            }

            updates.is_active = is_active;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "ไม่มีข้อมูลที่ต้องการแก้ไข"
            });
        }

        updates.updated_at = new Date().toISOString();

        const { data: user, error } = await supabase
            .from("users")
            .update(updates)
            .eq("id", id)
            .is("deleted_at", null)
            .select(`
                id,
                email,
                full_name,
                phone,
                role,
                is_active,
                updated_at
            `)
            .maybeSingle();

        if (error) throw error;

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "ไม่พบสมาชิก"
            });
        }

        return res.status(200).json({
            success: true,
            message: "แก้ไขสมาชิกสำเร็จ",
            user
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "ไม่สามารถแก้ไขสมาชิกได้"
        });
    }
};


// =====================================
// CHANGE USER ROLE
// =====================================

export const changeUserRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { role } = req.body;

        const allowedRoles = [
            "customer",
            "staff",
            "manager",
            "admin"
        ];

        if (!allowedRoles.includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Role ไม่ถูกต้อง"
            });
        }

        if (id === req.user.id) {
            return res.status(403).json({
                success: false,
                message: "ไม่สามารถเปลี่ยน Role ตัวเองได้"
            });
        }

        const { data: user, error } = await supabase
            .from("users")
            .update({
                role,
                updated_at: new Date().toISOString()
            })
            .eq("id", id)
            .is("deleted_at", null)
            .select(`
                id,
                email,
                full_name,
                role
            `)
            .maybeSingle();

        if (error) throw error;

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "ไม่พบสมาชิก"
            });
        }

        return res.status(200).json({
            success: true,
            message: "เปลี่ยน Role สำเร็จ",
            user
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "ไม่สามารถเปลี่ยน Role ได้"
        });
    }
};


// =====================================
// SOFT DELETE USER
// =====================================

export const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        if (id === req.user.id) {
            return res.status(403).json({
                success: false,
                message: "ไม่สามารถลบบัญชีตัวเองได้"
            });
        }

        const { data: user, error } = await supabase
            .from("users")
            .update({
                deleted_at: new Date().toISOString(),
                is_active: false,
                updated_at: new Date().toISOString()
            })
            .eq("id", id)
            .is("deleted_at", null)
            .select("id, email, full_name")
            .maybeSingle();

        if (error) throw error;

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "ไม่พบสมาชิก"
            });
        }

        return res.status(200).json({
            success: true,
            message: "ลบสมาชิกสำเร็จ",
            user
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "ไม่สามารถลบสมาชิกได้"
        });
    }
};