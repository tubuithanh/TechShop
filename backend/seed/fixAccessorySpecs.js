// Sửa thông số kỹ thuật của các phụ kiện ĐÃ CÓ trong database (SỬA LỖI KAN-35 / TS_080).
// Trước đây seed chọn ngẫu nhiên công suất / chất liệu / tương thích cho mọi phụ kiện; script này ghi thông số đúng
// theo seed/accessorySpecs.js (giữ màu sắc, bảo hành và các thông số khác), sửa luôn dòng "Thông số nổi bật" trong mô tả.
// Chỉ sửa sản phẩm danh mục "Phụ kiện" có tên trong bảng; chạy lại an toàn.
//   node seed/fixAccessorySpecs.js                                  (MongoDB local)
//   MONGO_URI=<atlas> node seed/fixAccessorySpecs.js --allow-remote  (database online)
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const { resolveMongoUri } = require('../config/db');
const Product = require('../models/Product');
const Category = require('../models/Category');
require('../models/Brand');
const { accessorySpecsFor } = require('./accessorySpecs');

// "Sạc dự phòng 20000mAh" cũ trùng tên giữa Baseus và Xiaomi (KAN-36) -> phân biệt theo thương hiệu
const lookupTitle = (title, brand) =>
  /^Sạc dự phòng 20000mAh$/i.test(title.trim()) && /xiaomi/i.test(brand || '') ? 'Sạc dự phòng Xiaomi 20000mAh' : title;

const specLineOf = (specs) => Object.entries(specs).slice(0, 5).map(([k, v]) => `${k}: ${v}`).join(' — ');

async function main() {
  const uri = resolveMongoUri();
  const remote = !/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(uri);
  if (remote && !process.argv.includes('--allow-remote')) throw new Error('Đây là database online. Thêm --allow-remote nếu thật sự muốn sửa thông số sản phẩm trên đó.');
  await mongoose.connect(uri);
  const cat = await Category.findOne({ slug: 'phu-kien' });
  if (!cat) throw new Error('Không có danh mục phu-kien');
  const products = await Product.find({ categoryId: cat._id }).populate('brandId', 'name');
  let fixed = 0;
  for (const p of products) {
    const own = accessorySpecsFor(lookupTitle(p.title, p.brandId?.name));
    if (!own) { console.log(`- bỏ qua (không có trong bảng): ${p.title} [${p.slug}]`); continue; }
    const old = p.specifications instanceof Map ? Object.fromEntries(p.specifications) : { ...(p.specifications || {}) };
    // Giữ thứ tự: thông số đúng lên trước (mô tả lấy 5 thông số đầu), rồi màu sắc / bảo hành / thông số khác
    const specs = { ...own };
    for (const [k, v] of Object.entries(old)) if (!(k in specs)) specs[k] = v;
    const same = JSON.stringify(old) === JSON.stringify(specs);
    if (same) { console.log(`= đã đúng: ${p.title} [${p.slug}]`); continue; }
    p.specifications = specs;
    if (p.description) p.description = p.description.replace(/Thông số nổi bật: [\s\S]*?\. Sản phẩm/, `Thông số nổi bật: ${specLineOf(specs)}. Sản phẩm`);
    await p.save();
    fixed += 1;
    console.log(`✓ ${p.title} [${p.slug}]: ${own['Công suất/Dung lượng']} | ${own['Chất liệu']}`);
  }
  console.log(`Đã sửa ${fixed}/${products.length} sản phẩm phụ kiện`);
  await mongoose.disconnect();
}

main().catch(async (e) => { console.error(e.message); await mongoose.disconnect(); process.exit(1); });
