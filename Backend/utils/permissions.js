// ตารางสิทธิ์ของบทบาทหลังบ้าน แก้ที่ไฟล์นี้ที่เดียว
// ชื่อสิทธิ์ใช้กับ requirePermission("...") ในทุก route
export const BACKOFFICE_ROLES = ["admin", "manager", "staff"];
export const ALL_ROLES = ["customer", "staff", "manager", "admin"];

const MATRIX = {
    admin: ["users.manage", "audit.view", "products.view", "products.edit", "orders.view", "orders.update", "orders.cancel"],
    manager: ["audit.view", "products.view", "products.edit", "orders.view", "orders.update", "orders.cancel"],
    staff: ["products.view", "orders.view", "orders.update"],
};

export const permissionsFor = (role) => MATRIX[role] ?? [];
export const can = (role, permission) => permissionsFor(role).includes(permission);