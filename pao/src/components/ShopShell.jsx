import Navbar from "../layout/Navbar.jsx";

const css = `
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@300;400;500;600&family=Prompt:wght@500;600;700&display=swap');
.shop-root{font-family:'IBM Plex Sans Thai',system-ui,sans-serif}
.f-display{font-family:'Prompt','IBM Plex Sans Thai',sans-serif;letter-spacing:-.02em}
`;

// เรียกหลังเพิ่ม/แก้/ลบตะกร้า เพื่อให้ตัวเลขบน navbar อัปเดต
export const notifyCartChanged = () => window.dispatchEvent(new Event("cart:changed"));

// โครงหน้าของฝั่งร้านค้า: navbar + ฟอนต์ + พื้นหลัง
export default function ShopShell({ children }) {
    return (
        <div className="shop-root min-h-screen bg-[#f8f6f1] text-[#1a2b22]">
            <style>{css}</style>
            <Navbar />
            {children}
        </div>
    );
}