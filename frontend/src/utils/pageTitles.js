// utils/pageTitles.js - tiêu đề tab trình duyệt theo từng trang (SỬA LỖI KAN-37 / TS_082)
// Trước đây TitleManager đặt document.title = tên website cho MỌI trang nên tab nào cũng là "TechShop".
// Trang có dữ liệu riêng (chi tiết sản phẩm, bài viết) tự đặt tiêu đề bằng hook usePageTitle.

// [đường dẫn, tên trang] - đường dẫn có ":" là tham số; so khớp CHÍNH XÁC từng đoạn, mục cụ thể đặt trước
const ROUTES = [
  ['/products/:slug', 'Chi tiết sản phẩm'], // tạm thời, trang sẽ đổi thành tên sản phẩm khi tải xong
  ['/products', 'Sản phẩm'],
  ['/compare', 'So sánh sản phẩm'],
  ['/cart', 'Giỏ hàng'],
  ['/checkout', 'Thanh toán'],
  ['/login', 'Đăng nhập'],
  ['/register', 'Đăng ký tài khoản'],
  ['/forgot-password', 'Quên mật khẩu'],
  ['/stores', 'Hệ thống cửa hàng'],
  ['/promotions', 'Khuyến mãi & Ưu đãi'],
  ['/tin-tuc/:slug', 'Tin tức'],
  ['/tin-tuc', 'Tin tức'],
  ['/tra-cuu-hoa-don', 'Tra cứu hóa đơn'],
  ['/tra-cuu-bao-hanh', 'Tra cứu bảo hành'],
  ['/van-chuyen/:code', 'Theo dõi vận chuyển'],
  ['/payment/vnpay-return', 'Kết quả thanh toán'],
  ['/payment/momo-return', 'Kết quả thanh toán'],
  ['/account/orders/:id', 'Chi tiết đơn hàng'],
  ['/account/profile', 'Thông tin tài khoản'],
  ['/account/addresses', 'Sổ địa chỉ'],
  ['/account/wishlist', 'Sản phẩm yêu thích'],
  ['/account/loyalty', 'Thành viên & điểm thưởng'],
  ['/account/orders', 'Đơn hàng của tôi'],
  ['/account/warranties', 'Bảo hành của tôi'],
  ['/account/vouchers', 'Mã giảm giá của tôi'],
  ['/account/notifications', 'Thông báo'],
  ['/account', 'Tài khoản của tôi'],
  ['/admin/analytics', 'Quản trị - Thống kê'],
  ['/admin/products', 'Quản trị - Sản phẩm'],
  ['/admin/orders', 'Quản trị - Đơn hàng'],
  ['/admin/pos', 'Bán hàng tại quầy'],
  ['/admin/warranties', 'Quản trị - Bảo hành'],
  ['/admin/warranty-cards', 'Quản trị - Phiếu bảo hành'],
  ['/admin/customers', 'Quản trị - Khách hàng'],
  ['/admin/vouchers', 'Quản trị - Mã giảm giá'],
  ['/admin/promotions', 'Quản trị - Khuyến mãi'],
  ['/admin/reviews', 'Quản trị - Đánh giá'],
  ['/admin/inventory', 'Quản trị - Tồn kho'],
  ['/admin/articles', 'Quản trị - Bài viết'],
  ['/admin/chat', 'Quản trị - Tin nhắn'],
  ['/admin/deliveries', 'Quản trị - Giao hàng'],
  ['/admin/my-deliveries', 'Đơn giao của tôi'],
  ['/admin/audit-logs', 'Quản trị - Nhật ký thao tác'],
  ['/admin/locations', 'Quản trị - Chi nhánh'],
  ['/admin/slides', 'Quản trị - Banner'],
  ['/admin/settings', 'Quản trị - Cấu hình'],
  ['/admin', 'Trang quản trị']
];

const matches = (pattern, path) => {
  const a = pattern.split('/').filter(Boolean);
  const b = path.split('/').filter(Boolean);
  return a.length === b.length && a.every((seg, i) => seg.startsWith(':') || seg === b[i]);
};

// Tên trang theo đường dẫn; null = dùng tiêu đề mặc định của website (trang chủ, trang chưa khai báo)
export function titleForPath(pathname) {
  const path = String(pathname || '/').replace(/\/+$/, '') || '/';
  const hit = ROUTES.find(([pattern]) => matches(pattern, path));
  return hit ? hit[1] : null;
}
