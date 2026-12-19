// utils/storePolicy.js - các cam kết dịch vụ dùng chung cho trang chủ, trang chính sách, điều khoản, chi tiết sản phẩm
// SỬA LỖI (KAN-51 / TS_096): trang chủ trước đây ghi "Đổi trả trong vòng 7 ngày", "Nội thành trong 2 giờ",
// "Bảo hành lên đến 24 tháng" trong khi trang chính sách ghi đổi mới 30 ngày, nội thành 1–2 ngày làm việc,
// bảo hành 12–36 tháng. Nay mọi nơi lấy chung từ đây - sửa một chỗ là đồng bộ cả website.
export const RETURN_DAYS = 30; // đổi mới miễn phí nếu lỗi nhà sản xuất, tính từ ngày nhận hàng
export const INNER_CITY_DELIVERY = '1–2 ngày làm việc'; // nội thành các tỉnh/thành có chi nhánh
export const WARRANTY_DEVICE_MONTHS = '12–36'; // điện thoại, laptop, máy tính bảng
export const WARRANTY_ACCESSORY_MONTHS = '6–12'; // phụ kiện
export const WARRANTY_MAX_MONTHS = 36;

// 4 ô cam kết ở trang chủ - mỗi ô dẫn tới trang chính sách tương ứng
export const SERVICE_PROMISES = {
  shipping: { title: 'Giao hàng nhanh', desc: `Nội thành ${INNER_CITY_DELIVERY}`, to: '/chinh-sach-giao-hang' },
  returns: { title: 'Đổi trả dễ dàng', desc: `Đổi mới miễn phí ${RETURN_DAYS} ngày`, to: '/chinh-sach-doi-tra' },
  warranty: { title: 'Bảo hành chính hãng', desc: `Lên đến ${WARRANTY_MAX_MONTHS} tháng`, to: '/chinh-sach-bao-hanh' }
};
