// src/api/shopApi.js : API สาธารณะของร้านค้า (ไม่ต้อง login)
import { api } from "./authApi";

export const productsAPI = async (params) => (await api.get("/products", { params })).data;
export const productAPI = async (id) => (await api.get(`/products/${id}`)).data;
export const categoriesAPI = async () => (await api.get("/products/categories")).data;