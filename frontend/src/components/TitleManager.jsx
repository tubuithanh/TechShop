import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSettings } from '../store/SettingsContext';
import { siteTitleOf, pageTitle } from '../utils/siteHead';
import { titleForPath } from '../utils/pageTitles'; // tên trang theo đường dẫn (KAN-37)

// Mỗi lần chuyển trang: đặt lại tiêu đề mặc định theo Cấu hình hệ thống. Đặt TRƯỚC <Routes> nên chạy trước
// effect của trang con -> trang nào có tiêu đề riêng (Chính sách, Tra cứu bảo hành...) sẽ ghi đè sau đó.
// Trước đây tiêu đề riêng của trang trước bị giữ lại khi chuyển sang trang khác.
export default function TitleManager() {
  const { pathname } = useLocation();
  const { settings, loading } = useSettings();
  // Phụ thuộc vào CHUỖI tiêu đề (không phải cả đối tượng settings) - tải lại cấu hình mà tiêu đề không đổi thì
  // không ghi đè tiêu đề riêng của trang đang xem
  const siteTitle = siteTitleOf(settings);
  // SỬA LỖI (KAN-37 / TS_082): trước đây mọi trang đều là tên website; nay "Giỏ hàng | TechShop", "Đăng nhập | TechShop"...
  const name = titleForPath(pathname);
  const title = name ? pageTitle(name, settings) : siteTitle;
  useEffect(() => {
    if (!loading) document.title = title;
  }, [pathname, title, loading]);
  return null;
}
