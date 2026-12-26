// Sửa giá laptop / màn hình bị ngược cấu hình trong cùng dòng máy (SỬA LỖI KAN-45 / TS_090).
// Với mỗi dòng máy có cặp ngược giá: giữ mức giá chung của dòng (trung vị), đặt lại giá tăng dần theo bậc cấu hình
// (laptop +15% mỗi bậc RAM/SSD, màn hình +20% mỗi bậc kích thước) và dùng chung 1 tỷ lệ giảm giá cho cả dòng.
// Dòng máy đang đúng thứ tự thì giữ nguyên. Chạy lại nhiều lần an toàn.
//   node seed/fixConfigPrices.js                                    (MongoDB local)
//   node seed/fixConfigPrices.js --dry-run                          (chỉ liệt kê, không sửa)
//   MONGO_URI=<atlas> node seed/fixConfigPrices.js --allow-remote   (database online)
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const { resolveMongoUri } = require('../config/db');
const Product = require('../models/Product');
require('../models/Brand'); // hook tìm kiếm của Product cần tên thương hiệu, danh mục
require('../models/Category');
const { groupByModel, findConfigPriceInversions, plannedGroupPrices, roundPrice } = require('../utils/configPricing');

const vnd = (n) => `${Number(n).toLocaleString('vi-VN')}đ`;

async function fixConfigPrices({ dryRun = false, log = console.log } = {}) {
  const products = await Product.find({ isActive: true }).select('title categoryId brandId price salePrice effectivePrice').lean();
  const before = findConfigPriceInversions(products);
  const badGroups = new Set(before.map((p) => p.model.toLowerCase()));
  let changed = 0;
  for (const group of groupByModel(products)) {
    if (!badGroups.has(group.model.toLowerCase())) continue;
    // tỷ lệ giảm giá chung của dòng máy = trung vị tỷ lệ đang có (0 nếu đa số không giảm)
    const rates = group.items.map((x) => (x.product.salePrice && x.product.price ? 1 - x.product.salePrice / x.product.price : 0)).sort((a, b) => a - b);
    const rate = Math.round(rates[Math.floor(rates.length / 2)] * 100) / 100;
    log(`${dryRun ? '•' : '✓'} ${group.model}`);
    for (const { item, price } of plannedGroupPrices(group).sort((a, b) => a.price - b.price)) {
      const salePrice = rate > 0 ? roundPrice(price * (1 - rate)) : undefined;
      log(`    ${item.config.label}: ${vnd(item.product.effectivePrice ?? item.product.price)} -> ${vnd(salePrice ?? price)}`);
      if (dryRun) continue;
      const doc = await Product.findById(item.product._id);
      doc.variants.forEach((v) => { v.price = price; v.salePrice = salePrice; }); // config: các phiên bản chỉ khác màu, cùng giá
      await doc.save(); // hook của Product tự tính lại price / salePrice / effectivePrice cấp sản phẩm
      changed += 1;
    }
  }
  const after = dryRun ? before : findConfigPriceInversions(await Product.find({ isActive: true }).select('title categoryId brandId price salePrice effectivePrice').lean());
  log(`${before.length} cặp ngược giá trong ${badGroups.size} dòng máy${dryRun ? ' (chưa sửa - bỏ --dry-run để sửa)' : ` - đã đặt lại giá ${changed} sản phẩm, còn ${after.length} cặp ngược giá`}`);
  return { before: before.length, after: after.length, changed };
}

async function main() {
  const uri = resolveMongoUri();
  const remote = !/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(uri);
  if (remote && !process.argv.includes('--allow-remote')) throw new Error('Đây là database online. Thêm --allow-remote nếu thật sự muốn sửa dữ liệu trên đó.');
  await mongoose.connect(uri);
  await fixConfigPrices({ dryRun: process.argv.includes('--dry-run') });
  await mongoose.disconnect();
}

if (require.main === module) main().catch(async (e) => { console.error(e.message); await mongoose.disconnect(); process.exit(1); });
module.exports = { fixConfigPrices };
