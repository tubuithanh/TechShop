// Đổi tên các sản phẩm ĐÃ CÓ bị trùng tên trong database (SỬA LỖI KAN-36 / TS_081).
// Seed cũ tạo 2 sản phẩm khác nhau (Baseus, Xiaomi) cùng tên "Sạc dự phòng 20000mAh"; script này thêm thương hiệu vào tên,
// GIỮ NGUYÊN slug (đường dẫn cũ, đơn hàng, đánh giá không bị ảnh hưởng) và cập nhật từ khóa tìm kiếm. Chạy lại an toàn.
// Cuối cùng liệt kê các tên còn trùng (nếu có) để quản trị tự đổi.
//   node seed/fixDuplicateProductNames.js                                  (MongoDB local)
//   MONGO_URI=<atlas> node seed/fixDuplicateProductNames.js --allow-remote  (database online)
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const { resolveMongoUri } = require('../config/db');
const Product = require('../models/Product');
require('../models/Brand');
require('../models/Category');

const RENAMES = [{ title: 'Sạc dự phòng 20000mAh', brands: { Baseus: 'Sạc dự phòng Baseus 20000mAh', Xiaomi: 'Sạc dự phòng Xiaomi 20000mAh' } }];

async function main() {
  const uri = resolveMongoUri();
  const remote = !/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(uri);
  if (remote && !process.argv.includes('--allow-remote')) throw new Error('Đây là database online. Thêm --allow-remote nếu thật sự muốn đổi tên sản phẩm trên đó.');
  await mongoose.connect(uri);
  for (const r of RENAMES) {
    const list = await Product.find({ title: r.title }).populate('brandId', 'name');
    for (const p of list) {
      const next = r.brands[p.brandId?.name];
      if (!next) { console.log(`- bỏ qua ${p.slug}: thương hiệu "${p.brandId?.name}" chưa có tên mới`); continue; }
      p.title = next;
      await p.save(); // plugin tìm kiếm tính lại searchTokens khi lưu
      console.log(`✓ ${p.slug}: "${r.title}" -> "${next}"`);
    }
  }
  const dups = await Product.aggregate([
    { $group: { _id: { $toLower: { $trim: { input: '$title' } } }, n: { $sum: 1 }, slugs: { $push: '$slug' } } },
    { $match: { n: { $gt: 1 } } }
  ]);
  console.log(dups.length ? `Còn ${dups.length} tên trùng: ${dups.map((d) => `${d._id} (${d.slugs.join(', ')})`).join('; ')}` : 'Không còn sản phẩm trùng tên');
  await mongoose.disconnect();
}

main().catch(async (e) => { console.error(e.message); await mongoose.disconnect(); process.exit(1); });
