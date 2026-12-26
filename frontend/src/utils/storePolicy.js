// utils/storePolicy.js - các cam kết dịch vụ dùng chung cho trang chủ, trang chính sách, điều khoản, chi tiết sản phẩm
// SỬA LỖI (KAN-51 / TS_096): trang chủ trước đây ghi "Đổi trả trong vòng 7 ngày", "Nội thành trong 2 giờ",
// "Bảo hành lên đến 24 tháng" trong khi trang chính sách ghi đổi mới 30 ngày, nội thành 1–2 ngày làm việc,
// bảo hành 12–36 tháng. Nay mọi nơi lấy chung từ đây - sửa một chỗ là đồng bộ cả website.
export const RETURN_DAYS = 30; // đổi mới miễn phí nếu lỗi nhà sản xuất, tính từ ngày nhận hàng
export const INNER_CITY_DELIVERY = '1–2 ngày làm việc'; // nội thành các tỉnh/thành có chi nhánh
export const OTHER_AREA_DELIVERY = '3–5 ngày làm việc'; // các khu vực khác (KAN-60: trang sản phẩm từng ghi "1 - 3 ngày toàn quốc")
export const WARRANTY_START_TEXT = 'ngày giao hàng thành công'; // sổ bảo hành tạo lúc giao thành công (KAN-60: từng ghi "ngày mua")

// Dòng phí giao hàng ở trang sản phẩm theo cấu hình (KAN-60: trước đây luôn ghi "Miễn phí giao hàng tận nơi"
// trong khi trang thanh toán tính phí và chính sách chỉ miễn phí cho đơn từ ngưỡng cấu hình)
export function shippingPromise(price, { freeShippingThreshold = 0, defaultShippingFee = 30000 } = {}, storeCount = 0) {
  const vnd = (n) => `${Number(n).toLocaleString('vi-VN')}đ`;
  const pickup = storeCount > 0 ? `, hoặc nhận miễn phí tại ${storeCount} cửa hàng` : ', hoặc nhận miễn phí tại cửa hàng';
  if (freeShippingThreshold > 0 && price >= freeShippingThreshold) return `Miễn phí giao hàng tận nơi (đơn từ ${vnd(freeShippingThreshold)})${pickup}`;
  if (freeShippingThreshold > 0) return `Miễn phí giao hàng cho đơn từ ${vnd(freeShippingThreshold)} (phí giao tiêu chuẩn ${vnd(defaultShippingFee)})${pickup}`;
  return `Phí giao hàng tận nơi ${vnd(defaultShippingFee)}${pickup}`;
}
export const WARRANTY_DEVICE_MONTHS = '12–36'; // điện thoại, laptop, máy tính bảng
export const WARRANTY_ACCESSORY_MONTHS = '6–12'; // phụ kiện
export const WARRANTY_MAX_MONTHS = 36;

// 4 ô cam kết ở trang chủ - mỗi ô dẫn tới trang chính sách tương ứng
export const SERVICE_PROMISES = {
  shipping: { title: 'Giao hàng nhanh', desc: `Nội thành ${INNER_CITY_DELIVERY}`, to: '/chinh-sach-giao-hang' },
  returns: { title: 'Đổi trả dễ dàng', desc: `Đổi mới miễn phí ${RETURN_DAYS} ngày`, to: '/chinh-sach-doi-tra' },
  warranty: { title: 'Bảo hành chính hãng', desc: `Lên đến ${WARRANTY_MAX_MONTHS} tháng`, to: '/chinh-sach-bao-hanh' }
};
