// Xóa liên kết mạng xã hội KHÔNG hợp lệ đang lưu trong Cấu hình hệ thống (SỬA LỖI KAN-56 / TS_118, KAN-57 / TS_119).
// Giá trị thử còn sót ("fb.com/NEW", "yt.com/old"...) hoặc "javascript:..." bị đặt về rỗng (ẩn biểu tượng ở chân trang);
// liên kết https:// hợp lệ giữ nguyên. Sau đó nhập lại liên kết thật ở Quản trị -> Cấu hình hệ thống. Chạy lại an toàn.
//   node seed/fixSocialLinks.js                                  (MongoDB local)
//   MONGO_URI=<atlas> node seed/fixSocialLinks.js --allow-remote  (database online)
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const { resolveMongoUri } = require('../config/db');
const Setting = require('../models/Setting');
const { SOCIAL_KEYS, isValidSocialUrl } = require('../utils/socialLinks');

async function main() {
  const uri = resolveMongoUri();
  const remote = !/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(uri);
  if (remote && !process.argv.includes('--allow-remote')) throw new Error('Đây là database online. Thêm --allow-remote nếu thật sự muốn sửa cấu hình trên đó.');
  await mongoose.connect(uri);
  const settings = await Setting.findOne();
  if (!settings) { console.log('Chưa có cấu hình'); return mongoose.disconnect(); }
  const links = { ...(settings.toObject().socialLinks || {}) };
  let changed = 0;
  for (const [key, label] of Object.entries(SOCIAL_KEYS)) {
    const value = String(links[key] || '').trim();
    if (value && !isValidSocialUrl(value)) {
      console.log(`✓ ${label}: "${value}" -> "" (không hợp lệ, cần nhập lại liên kết https:// thật)`);
      links[key] = '';
      changed += 1;
    } else console.log(`= ${label}: ${value ? `"${value}" hợp lệ` : 'trống'}`);
  }
  if (changed) { settings.socialLinks = links; await settings.save(); }
  console.log(changed ? `Đã xóa ${changed} liên kết không hợp lệ` : 'Không có liên kết nào cần sửa');
  await mongoose.disconnect();
}

main().catch(async (e) => { console.error(e.message); await mongoose.disconnect(); process.exit(1); });
