// Đồng bộ số sao trung bình / số đánh giá trên sản phẩm theo đánh giá thực tế (SỬA LỖI KAN-46 / TS_091).
// Dữ liệu đang lệch do đánh giá từng được thêm theo đường không tính lại. Chạy lại nhiều lần an toàn.
//   node seed/syncProductRatings.js                                    (MongoDB local)
//   node seed/syncProductRatings.js --dry-run                          (chỉ liệt kê, không sửa)
//   MONGO_URI=<atlas> node seed/syncProductRatings.js --allow-remote   (database online)
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const { resolveMongoUri } = require('../config/db');
require('../models/Product');
require('../models/Review');
const { syncAllProductRatings } = require('../utils/productRating');

async function main() {
  const uri = resolveMongoUri();
  const remote = !/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(uri);
  if (remote && !process.argv.includes('--allow-remote')) throw new Error('Đây là database online. Thêm --allow-remote nếu thật sự muốn sửa dữ liệu trên đó.');
  const dryRun = process.argv.includes('--dry-run');
  await mongoose.connect(uri);
  const { total, mismatched } = await syncAllProductRatings({ fix: !dryRun });
  for (const m of mismatched) {
    console.log(`${dryRun ? '•' : '✓'} ${m.title}: ${m.stored.ratingAverage}★ (${m.stored.ratingCount} đánh giá) -> ${m.actual.ratingAverage}★ (${m.actual.ratingCount} đánh giá)`);
  }
  console.log(`${mismatched.length}/${total} sản phẩm lệch${mismatched.length ? (dryRun ? ' (chưa sửa - bỏ --dry-run để sửa)' : ' - đã đồng bộ') : ''}`);
  await mongoose.disconnect();
}

main().catch(async (e) => { console.error(e.message); await mongoose.disconnect(); process.exit(1); });
