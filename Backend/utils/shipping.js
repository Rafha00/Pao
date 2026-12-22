// ค่าส่ง: ตั้งที่ .env  SHIPPING_FEE=50 (ค่าตั้งต้น 50)  FREE_SHIPPING_MIN=0 (ส่งฟรีเมื่อยอดสินค้าถึงค่านี้ 0 = ปิด)
// อ่านค่าตอนเรียกใช้เสมอ (dotenv โหลดหลัง import)
export const shippingConfig = () => {
    const fee = Number(process.env.SHIPPING_FEE);
    const free = Number(process.env.FREE_SHIPPING_MIN);
    return { base: Number.isFinite(fee) && fee >= 0 ? fee : 50, freeFrom: Number.isFinite(free) && free > 0 ? free : 0 };
};

// ใช้แสดงตัวอย่างในตะกร้า ส่วนยอดจริงตอนสั่งซื้อคิดในฟังก์ชันฐานข้อมูล (กฎเดียวกัน)
export const shippingFee = (subtotal) => {
    const { base, freeFrom } = shippingConfig();
    return freeFrom > 0 && subtotal >= freeFrom ? 0 : base;
};