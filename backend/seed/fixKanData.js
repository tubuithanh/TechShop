// Sửa DỮ LIỆU ĐÃ CÓ cho 5 bug kiểm thử lại: KAN-36, KAN-35, KAN-42, KAN-45, KAN-46 - chạy 1 lệnh, đúng thứ tự.
// Bản sửa code trước đây chỉ làm đúng cho dữ liệu MỚI; database tạo từ dữ liệu mẫu cũ (1.000 sản phẩm) vẫn giữ lỗi.
//
//   node seed/fixKanData.js --dry-run                  xem trước, KHÔNG ghi gì (database trong backend/.env)
//   node seed/fixKanData.js                            sửa database local
//   node seed/fixKanData.js --allow-remote --dry-run   xem trước trên database online
//   node seed/fixKanData.js --allow-remote             sửa database online (nên sao lưu trước)
//
// An toàn khi chạy lại nhiều lần: lần sau chỉ báo "đã đúng". Không xóa sản phẩm nào: bản trùng chuyển "ngừng bán".
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const { resolveMongoUri } = require('../config/db');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Brand = require('../models/Brand');
const Voucher = require('../models/Voucher');
const Order = require('../models/Order');
const Review = require('../models/Review');
const { planDuplicateFixes, countDuplicates } = require('../utils/duplicateNames');
const { accessorySpecsFor } = require('./accessorySpecs');
const { findConfigPriceInversions } = require('../utils/configPricing');
const { fixConfigPrices } = require('./fixConfigPrices');
const { syncAllProductRatings } = require('../utils/productRating');

const DRY = process.argv.includes('--dry-run');
const tag = DRY ? '•' : '✓';
const head = (t) => console.log(`\n=== ${t} ===`);

// ---------- KAN-36: tên trùng ----------
async function fixDuplicates() {
  head('KAN-36 Sản phẩm trùng tên');
  const raw = await Product.find({ isActive: true }).select('title brandId isActive soldCount').populate('brandId', 'name').lean();
  const orderCounts = new Map((await Order.aggregate([{ $unwind: '$items' }, { $group: { _id: '$items.productId', n: { $sum: 1 } } }])).map((x) => [String(x._id), x.n]));
  const reviewCounts = new Map((await Review.aggregate([{ $group: { _id: '$productId', n: { $sum: 1 } } }])).map((x) => [String(x._id), x.n]));
  const products = raw.map((p) => ({ _id: p._id, title: p.title, brand: p.brandId?.name || '', isActive: p.isActive, soldCount: p.soldCount, orders: orderCounts.get(String(p._id)) || 0, reviews: reviewCounts.get(String(p._id)) || 0 }));
  const before = countDuplicates(products);
  const { renames, deactivate } = planDuplicateFixes(products);
  console.log(`Trước: ${before.items}/${products.length} sản phẩm đang bán nằm trong ${before.names} tên trùng`);
  console.log(`${tag} Ngừng bán ${deactivate.length} bản trùng (cùng tên, cùng hãng); ${tag} đổi tên ${renames.length} sản phẩm (cùng tên, khác hãng)`);
  for (const r of renames.slice(0, 10)) console.log(`   "${r.from}" -> "${r.to}"`);
  if (!DRY) {
    for (const d of deactivate) await Product.updateOne({ _id: d._id }, { $set: { isActive: false } });
    for (const r of renames) { const doc = await Product.findById(r._id); doc.title = r.to; await doc.save(); } // save() để plugin tìm kiếm tính lại
    const after = countDuplicates(await Product.find({ isActive: true }).select('title isActive').lean());
    console.log(`Sau: còn ${after.items} sản phẩm đang bán trùng tên`);
  }
}

// ---------- KAN-35: thông số phụ kiện ----------
async function fixAccessories() {
  head('KAN-35 Thông số phụ kiện');
  const cat = await Category.findOne({ slug: 'phu-kien' });
  if (!cat) return console.log('Không có danh mục phu-kien');
  const list = await Product.find({ categoryId: cat._id }).populate('brandId', 'name');
  let fixed = 0; const missing = [];
  for (const p of list) {
    const own = accessorySpecsFor(p.title) || accessorySpecsFor(p.title.replace(new RegExp(`\\s*${p.brandId?.name || '#'}\\s*`, 'i'), ' ').replace(/\s+/g, ' ').trim());
    if (!own) { missing.push(p.title); continue; }
    const old = p.specifications instanceof Map ? Object.fromEntries(p.specifications) : { ...(p.specifications || {}) };
    const specs = { ...own };
    for (const [k, v] of Object.entries(old)) if (!(k in specs)) specs[k] = v;
    if (JSON.stringify(old) === JSON.stringify(specs)) continue;
    fixed += 1;
    if (DRY) continue;
    p.specifications = specs;
    if (p.description) p.description = p.description.replace(/Thông số nổi bật: [\s\S]*?\. Sản phẩm/, `Thông số nổi bật: ${Object.entries(specs).slice(0, 5).map(([k, v]) => `${k}: ${v}`).join(' — ')}. Sản phẩm`);
    await p.save();
  }
  console.log(`${tag} Sửa thông số ${fixed}/${list.length} phụ kiện` + (missing.length ? ` | chưa có bảng thông số: ${[...new Set(missing)].join('; ')}` : ''));
}

// ---------- KAN-62: thông số chính của điện thoại, máy tính bảng, laptop theo mẫu máy ----------
async function fixDeviceSpecs() {
  head('KAN-62 Thông số theo mẫu máy (điện thoại, máy tính bảng, laptop)');
  const { deviceSpecsFor } = require('./deviceSpecs');
  for (const slug of ['dien-thoai', 'may-tinh-bang', 'laptop']) {
    const cat = await Category.findOne({ slug });
    if (!cat) continue;
    const list = await Product.find({ categoryId: cat._id });
    let fixed = 0; const missing = [];
    for (const p of list) {
      const own = deviceSpecsFor(slug, p.title);
      if (!own) { missing.push(p.title); continue; }
      const old = p.specifications instanceof Map ? Object.fromEntries(p.specifications) : { ...(p.specifications || {}) };
      const specs = { ...old, ...own }; // giữ thứ tự cũ, ghi đè thông số chính
      if (JSON.stringify(old) === JSON.stringify(specs)) continue;
      fixed += 1;
      if (DRY) continue;
      p.specifications = specs;
      if (p.description) p.description = p.description.replace(/Thông số nổi bật: [\s\S]*?\. Sản phẩm/, `Thông số nổi bật: ${Object.entries(specs).slice(0, 5).map(([k, v]) => `${k}: ${v}`).join(' — ')}. Sản phẩm`);
      await p.save();
    }
    console.log(`${tag} ${cat.name}: sửa ${fixed}/${list.length}` + (missing.length ? ` | chưa có trong bảng: ${[...new Set(missing)].slice(0, 8).join('; ')}${missing.length > 8 ? '…' : ''}` : ''));
  }
}

// ---------- KAN-42: mã giảm giá ----------
const VOUCHER_FIXES = [
  { code: 'FREESHIP', set: { discountType: 'shipping' }, unset: { maxDiscountAmount: '' } },
  { code: 'CUOITUAN3', set: { weekdays: [6, 0], description: 'Cuối tuần giảm 3% tối đa 500K (chỉ Thứ 7, Chủ nhật)' } },
  { code: 'CHAOBAN5', set: { firstOrderOnly: true, description: 'Chào bạn mới: giảm 5% tối đa 300K cho đơn hàng đầu tiên' } },
  { code: 'SINHVIEN6', set: { description: 'Ưu đãi laptop: giảm 6% tối đa 1,2 triệu, áp dụng cho mọi khách hàng' } }
];
async function fixVouchers() {
  head('KAN-42 Quy tắc mã giảm giá');
  for (const f of VOUCHER_FIXES) {
    const v = await Voucher.findOne({ code: f.code }).lean();
    if (!v) { console.log(`${f.code}: không có trong database`); continue; }
    const needs = Object.entries(f.set).some(([k, val]) => JSON.stringify(v[k]) !== JSON.stringify(val)) || Object.keys(f.unset || {}).some((k) => v[k] !== undefined);
    if (!needs) { console.log(`${f.code}: đã đúng`); continue; }
    if (!DRY) await Voucher.updateOne({ code: f.code }, { $set: f.set, ...(f.unset ? { $unset: f.unset } : {}) });
    console.log(`${tag} ${f.code}: ${f.set.description || JSON.stringify(f.set)}`);
  }
}

// ---------- KAN-45: giá laptop theo cấu hình ----------
async function fixPrices() {
  head('KAN-45 Giá theo cấu hình');
  const r = await fixConfigPrices({ dryRun: DRY, log: () => {} });
  console.log(`${tag} ${r.before} cặp ngược giá` + (DRY ? '' : ` -> còn ${r.after} (đặt lại giá ${r.changed} sản phẩm)`));
}

// ---------- KAN-60: mô tả sản phẩm hứa "đổi trả trong 7 ngày đầu" trái chính sách 30 ngày ----------
async function fixDescriptions() {
  head('KAN-60 Cam kết đổi trả trong mô tả sản phẩm');
  const { RETURN_POLICY_SENTENCE, OLD_RETURN_SENTENCE } = require('./generateProducts');
  const list = await Product.find({ description: { $regex: OLD_RETURN_SENTENCE.source } }).select('description');
  if (!DRY) {
    for (const p of list) await Product.updateOne({ _id: p._id }, { $set: { description: p.description.replace(OLD_RETURN_SENTENCE, RETURN_POLICY_SENTENCE) } });
  }
  const left = DRY ? list.length : await Product.countDocuments({ description: { $regex: OLD_RETURN_SENTENCE.source } });
  console.log(`${tag} Sửa ${list.length} mô tả "đổi trả trong 7 ngày đầu" -> "đổi mới miễn phí trong 30 ngày"` + (DRY ? '' : ` | còn ${left}`));
}

// ---------- KAN-46: số sao / số đánh giá ----------
async function fixRatings() {
  head('KAN-46 Số sao và số đánh giá');
  const r = await syncAllProductRatings({ fix: !DRY });
  console.log(`${tag} ${r.mismatched.length}/${r.total} sản phẩm lệch với đánh giá thực tế` + (r.mismatched[0] ? ` (VD ${r.mismatched[0].title}: ${r.mismatched[0].stored.ratingCount} -> ${r.mismatched[0].actual.ratingCount})` : ''));
}

async function main() {
  const uri = resolveMongoUri();
  const remote = !/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(uri);
  if (remote && !process.argv.includes('--allow-remote')) throw new Error('Đây là database online. Thêm --allow-remote (nên chạy kèm --dry-run trước).');
  await mongoose.connect(uri);
  console.log(`${DRY ? 'XEM TRƯỚC (không ghi)' : 'ĐANG SỬA'} database ${remote ? 'ONLINE' : 'local'}`);
  await fixDuplicates(); // trước tiên: gộp trùng, các bước sau mới tính đúng nhóm cấu hình / phụ kiện
  await fixAccessories();
  await fixDeviceSpecs();
  await fixVouchers();
  await fixPrices();
  await fixDescriptions();
  await fixRatings(); // cuối cùng
  await mongoose.disconnect();
}
main().catch(async (e) => { console.error(e.message); await mongoose.disconnect(); process.exit(1); });
module.exports = { VOUCHER_FIXES };
