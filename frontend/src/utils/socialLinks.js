// utils/socialLinks.js - liên kết mạng xã hội ở chân trang (SỬA LỖI KAN-56 / TS_118, KAN-57 / TS_119), khớp backend utils/socialLinks.js
// Chỉ hiển thị liên kết https://<tên miền>; giá trị khác ("fb.com/NEW" mở ra trang 404, "javascript:..." chạy mã khi bấm)
// bị bỏ qua - biểu tượng không hiện thay vì thành liên kết hỏng / nguy hiểm.
export function safeSocialUrl(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 300 || /\s/.test(trimmed)) return '';
  try {
    const url = new URL(trimmed);
    return url.protocol === 'https:' && /\./.test(url.hostname) ? url.href : '';
  } catch {
    return '';
  }
}

// Lỗi khi admin nhập (null = hợp lệ); '' = để trống, không hiện biểu tượng
export function socialUrlError(value, label) {
  if (!value || !String(value).trim()) return null;
  return safeSocialUrl(value) ? null : `Liên kết ${label} phải là địa chỉ đầy đủ bắt đầu bằng https:// (VD: https://facebook.com/techshop)`;
}
