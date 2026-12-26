// utils/socialLinks.js - kiểm tra liên kết mạng xã hội ở Cấu hình hệ thống (SỬA LỖI KAN-56 / TS_118, KAN-57 / TS_119)
// Trước đây ghi thẳng mọi giá trị: "fb.com/NEW" (thiếu https:// nên trình duyệt hiểu là đường dẫn nội bộ -> trang 404)
// và cả "javascript:..." (hiển thị ở chân trang mọi trang, khách bấm là chạy mã - XSS lưu trữ).
const SOCIAL_KEYS = { facebook: 'Facebook', zalo: 'Zalo', youtube: 'YouTube', instagram: 'Instagram' };
const MAX_URL = 300;

// Chỉ nhận https://<tên miền>/...; '' = không hiển thị biểu tượng
function isValidSocialUrl(value) {
  if (value === '') return true;
  if (typeof value !== 'string' || value.length > MAX_URL || /\s/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && /\./.test(url.hostname);
  } catch {
    return false;
  }
}

// Trả { links } (chỉ các khóa hợp lệ đã gửi) hoặc { error } tiếng Việt
function parseSocialLinks(input) {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) return { error: 'Liên kết mạng xã hội không hợp lệ' };
  const links = {};
  for (const [key, label] of Object.entries(SOCIAL_KEYS)) {
    if (input[key] === undefined) continue;
    const value = typeof input[key] === 'string' ? input[key].trim() : input[key];
    if (!isValidSocialUrl(value)) return { error: `Liên kết ${label} phải là địa chỉ đầy đủ bắt đầu bằng https:// (VD: https://facebook.com/techshop)` };
    links[key] = value;
  }
  return { links };
}

module.exports = { SOCIAL_KEYS, isValidSocialUrl, parseSocialLinks };
