// utils/storePick.js - chọn sẵn chi nhánh xử lý đơn ở trang Thanh toán (SỬA LỖI KAN-34 / TS_079)
// Trước đây trang Thanh toán luôn chọn chi nhánh đủ hàng đầu tiên trong danh sách (sắp theo tên -> Cầu Giấy - Hà Nội),
// bỏ qua chi nhánh khách đã chọn ở trang sản phẩm và tỉnh của địa chỉ nhận.

export const CART_STORE_KEY = 'techshop.cartStore'; // chi nhánh khách chọn khi thêm vào giỏ (localStorage)

export const getCartStore = () => {
  try { return localStorage.getItem(CART_STORE_KEY) || ''; } catch { return ''; } // trình duyệt chặn lưu trữ -> coi như chưa chọn
};

export const setCartStore = (storeId) => {
  try { if (storeId) localStorage.setItem(CART_STORE_KEY, String(storeId)); } catch { /* trình duyệt chặn lưu trữ */ }
};

// Chuẩn hóa tên tỉnh/thành: bỏ dấu, chữ thường, bỏ tiền tố "TP." / "Thành phố" / "Tỉnh", gom các cách viết của TP.HCM
export const normalizeProvince = (value) => {
  let s = String(value || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd')
    .toLowerCase().replace(/[.,\-_/]/g, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(/^(thanh pho|tp|tinh)\s+/, '').trim();
  if (['hcm', 'ho chi minh', 'sai gon', 'saigon', 'hcmc'].includes(s)) return 'ho chi minh';
  if (['hn', 'ha noi', 'hanoi'].includes(s)) return 'ha noi';
  if (['dn', 'da nang', 'danang'].includes(s)) return 'da nang';
  return s;
};

export const sameProvince = (a, b) => {
  const x = normalizeProvince(a);
  const y = normalizeProvince(b);
  return Boolean(x) && x === y;
};

// Thứ tự ưu tiên (chỉ xét chi nhánh ĐỦ HÀNG cho cả giỏ):
//  1. chi nhánh khách đang chọn ở trang Thanh toán (nếu đã tự chọn)
//  2. chi nhánh khách đã chọn khi thêm sản phẩm vào giỏ
//  3. chi nhánh cùng tỉnh/thành với địa chỉ nhận
//  4. chi nhánh đủ hàng đầu tiên (như cũ); không có chi nhánh đủ hàng -> chi nhánh đầu danh sách
export function pickDefaultStore(stores, { current = '', cartStoreId = '', city = '' } = {}) {
  const list = Array.isArray(stores) ? stores : [];
  const enough = list.filter((s) => s.enough);
  const byId = (id) => id && enough.find((s) => String(s._id) === String(id));
  const chosen = byId(current) || byId(cartStoreId) || enough.find((s) => sameProvince(s.city, city)) || enough[0] || list[0];
  return chosen ? String(chosen._id) : '';
}
