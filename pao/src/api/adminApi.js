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