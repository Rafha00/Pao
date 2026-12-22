// src/api/shopApi.js : API ฝั่งลูกค้า (สินค้าเปิดสาธารณะ / ตะกร้า ที่อยู่ คำสั่งซื้อ ต้อง login)
import { api } from "./authApi";

const call = async (method, url, data) => (await api[method](url, data ?? {})).data;

// สินค้า (ไม่ต้อง login)
export const productsAPI = async (params) => (await api.get("/products", { params })).data;
export const productAPI = async (id) => (await api.get(`/products/${id}`)).data;
export const categoriesAPI = async () => (await api.get("/products/categories")).data;

// ตะกร้า
export const cartAPI = async () => (await api.get("/cart")).data;
export const addToCartAPI = (product_id, quantity) => call("post", "/cart/items", { product_id, quantity });
export const setCartQtyAPI = (productId, quantity) => call("patch", `/cart/items/${productId}`, { quantity });
export const removeCartItemAPI = (productId) => call("delete", `/cart/items/${productId}`);

// ที่อยู่จัดส่ง
export const addressesAPI = async () => (await api.get("/addresses")).data;
export const createAddressAPI = (body) => call("post", "/addresses", body);
export const updateAddressAPI = (id, body) => call("patch", `/addresses/${id}`, body);
export const deleteAddressAPI = (id) => call("delete", `/addresses/${id}`);

// คำสั่งซื้อ
export const checkoutAPI = (address_id) => call("post", "/orders/checkout", { address_id });
export const ordersAPI = async (params) => (await api.get("/orders", { params })).data;
export const orderAPI = async (id) => (await api.get(`/orders/${id}`)).data;

// ชำระเงิน (Stripe Checkout) และยกเลิกคำสั่งซื้อที่ยังไม่ชำระ
export const payOrderAPI = (id) => call("post", `/orders/${id}/pay`);
export const cancelOrderAPI = (id) => call("post", `/orders/${id}/cancel`);