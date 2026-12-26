// Cập nhật điều kiện cho các mã giảm giá ĐÃ CÓ trong database (SỬA LỖI KAN-40 / KAN-41 / KAN-42).
// generateVouchers.js chỉ thêm mã chưa có nên không sửa được mã cũ; script này chỉ sửa đúng 4 mã dưới đây, chạy lại an toàn.
//   node seed/fixVoucherRules.js                                  (MongoDB local)
//   MONGO_URI=<atlas> node seed/fixVoucherRules.js --allow-remote  (database online)
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const { resolveMongoUri } = require('../config/db');
const Voucher = require('../models/Voucher');

const FIXES = [
  // KAN-40: FREESHIP là mã giảm PHÍ VẬN CHUYỂN (tối đa bằng phí ship), không trừ vào tiền hàng
  { code: 'FREESHIP', set: { discountType: 'shipping' }, unset: { maxDiscountAmount: '' } },
  // KAN-41: CUOITUAN3 chỉ dùng Thứ 7, Chủ nhật
  { code: 'CUOITUAN3', set: { weekdays: [6, 0], description: 'Cuối tuần giảm 3% tối đa 500K (chỉ Thứ 7, Chủ nhật)' } },
  // KAN-42: CHAOBAN5 chỉ cho đơn hàng đầu tiên; SINHVIEN6 chưa có xác thực sinh viên -> sửa mô tả cho đúng
  { code: 'CHAOBAN5', set: { firstOrderOnly: true, description: 'Chào bạn mới: giảm 5% tối đa 300K cho đơn hàng đầu tiên' } },
  { code: 'SINHVIEN6', set: { description: 'Ưu đãi laptop: giảm 6% tối đa 1,2 triệu, áp dụng cho mọi khách hàng' } }
];

async function main() {
  const uri = resolveMongoUri();
  const remote = !/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(uri);
  if (remote && !process.argv.includes('--allow-remote')) throw new Error('Đây là database online. Thêm --allow-remote nếu thật sự muốn sửa mã giảm giá trên đó.');
  await mongoose.connect(uri);
  for (const f of FIXES) {
    const update = { $set: f.set, ...(f.unset ? { $unset: f.unset } : {}) };
    const r = await Voucher.updateOne({ code: f.code }, update);
    console.log(`${f.code}: ${r.matchedCount ? (r.modifiedCount ? 'đã cập nhật' : 'đã đúng, không cần sửa') : 'không có trong database'}`);
  }
  await mongoose.disconnect();
}

main().catch(async (e) => { console.error(e.message); await mongoose.disconnect(); process.exit(1); });
