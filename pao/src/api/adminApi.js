// src/api/adminApi.js
import { api } from "./authApi";

const get = async (url, params) => (await api.get(url, { params })).data;
const send = async (method, url, body) => (await api[method](url, body ?? {})).data;

export const meAPI = () => get("/auth/me");
export const logoutAPI = () => send("post", "/auth/logout");

export const adminStatsAPI = () => get("/admin/stats");
export const adminUsersAPI = (params) => get("/admin/users", params);
export const adminUserAPI = (id) => get(`/admin/users/${id}`);
export const adminSetRoleAPI = (id, role) => send("patch", `/admin/users/${id}/role`, { role });
export const adminSetStatusAPI = (id, is_active) => send("patch", `/admin/users/${id}/status`, { is_active });
export const adminUnlockAPI = (id) => send("post", `/admin/users/${id}/unlock`);
export const adminAuditAPI = (params) => get("/admin/audit", params);

// ---- สินค้า ----
export const adminCategoriesAPI = () => get("/admin/categories");
export const adminProductsAPI = (params) => get("/admin/products", params);
export const adminProductAPI = (id) => get(`/admin/products/${id}`);
export const adminCreateProductAPI = (body) => send("post", "/admin/products", body);
export const adminUpdateProductAPI = (id, body) => send("patch", `/admin/products/${id}`, body);
export const adminSetPrimaryImageAPI = (id, imageId) => send("patch", `/admin/products/${id}/images/${imageId}/primary`);
export const adminDeleteImageAPI = (id, imageId) => send("delete", `/admin/products/${id}/images/${imageId}`);
export const adminUploadImageAPI = async (id, file) => {
    const fd = new FormData();
    fd.append("image", file);
    return (await api.post(`/admin/products/${id}/images`, fd, { headers: { "Content-Type": "multipart/form-data" } })).data;
};

// ---- ออเดอร์ ----
export const adminOrdersAPI = (params) => get("/admin/orders", params);
export const adminOrderAPI = (id) => get(`/admin/orders/${id}`);
export const adminConfirmOrderAPI = (id) => send("post", `/admin/orders/${id}/confirm`);
export const adminShipOrderAPI = (id, body) => send("post", `/admin/orders/${id}/ship`, body);
export const adminCancelOrderAPI = (id, reason) => send("post", `/admin/orders/${id}/cancel`, { reason });