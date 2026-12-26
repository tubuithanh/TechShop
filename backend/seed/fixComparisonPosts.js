// Sửa các bài viết "So sánh A và B" / "Nên chọn A hay B" đang ghép 2 sản phẩm KHÁC danh mục (SỬA LỖI KAN-44 / TS_089).
// Giữ sản phẩm thứ nhất, thay sản phẩm thứ hai bằng sản phẩm đang bán CÙNG danh mục có giá gần nhất; cập nhật tiêu đề,
// đường dẫn (giữ số thứ tự cuối), ảnh minh họa và sản phẩm liên quan. Bài không tìm được sản phẩm thay thế thì ẩn (bỏ đăng).
// Chạy lại nhiều lần an toàn (bài đã đúng thì bỏ qua).
//   node seed/fixComparisonPosts.js                                    (MongoDB local)
//   node seed/fixComparisonPosts.js --dry-run                          (chỉ liệt kê, không sửa)
//   MONGO_URI=<atlas> node seed/fixComparisonPosts.js --allow-remote   (database online)
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const { resolveMongoUri } = require('../config/db');
const Post = require('../models/Post');
const Product = require('../models/Product');
const { makeSlug } = require('../utils/slug');
const { makePostImage } = require('./generatePosts');
const { isComparisonTitle, sameCategory, closestSameCategory, replaceSecondProduct } = require('../utils/postPairs');

async function fixComparisonPosts({ dryRun = false, log = console.log } = {}) {
  const products = await Product.find({ isActive: true }).select('title categoryId price salePrice effectivePrice').lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));
  const posts = await Post.find({ title: /^(So sánh|Nên chọn) / }).select('title slug category relatedProductIds isPublished').lean();
  const report = { checked: 0, fixed: [], hidden: [] };
  for (const post of posts) {
    if (!isComparisonTitle(post.title)) continue;
    report.checked += 1;
    const [a, b] = (post.relatedProductIds || []).map((id) => byId.get(String(id)) || null);
    if (a && b && sameCategory(a, b)) continue; // đã đúng
    const partner = a ? closestSameCategory(a, products) : null;
    const newTitle = a && b && partner ? replaceSecondProduct(post.title, b.title, partner.title) : null;
    if (!newTitle) {
      log(`${dryRun ? '•' : '✓'} ẨN "${post.title}" (không tìm được sản phẩm cùng loại để thay)`);
      report.hidden.push(post.title);
      if (!dryRun) await Post.updateOne({ _id: post._id }, { $set: { isPublished: false } });
      continue;
    }
    const suffix = (post.slug.match(/-(\d{4})$/) || [])[1];
    const slug = suffix ? `${makeSlug(newTitle)}-${suffix}` : makeSlug(newTitle);
    const slugTaken = await Post.exists({ slug, _id: { $ne: post._id } });
    log(`${dryRun ? '•' : '✓'} "${post.title}"\n    -> "${newTitle}"`);
    report.fixed.push({ from: post.title, to: newTitle });
    if (!dryRun) {
      const doc = await Post.findById(post._id); // lưu qua model để cập nhật luôn từ khóa tìm kiếm theo tiêu đề mới
      doc.set({
        title: newTitle,
        slug: slugTaken ? `${slug}-${String(post._id).slice(-4)}` : slug,
        featuredImage: makePostImage(newTitle, post.category),
        relatedProductIds: [a._id, partner._id]
      });
      await doc.save();
    }
  }
  log(`${report.fixed.length + report.hidden.length}/${report.checked} bài so sánh ghép khác loại${dryRun ? ' (chưa sửa - bỏ --dry-run để sửa)' : ` - đã sửa ${report.fixed.length}, ẩn ${report.hidden.length}`}`);
  return report;
}

async function main() {
  const uri = resolveMongoUri();
  const remote = !/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(uri);
  if (remote && !process.argv.includes('--allow-remote')) throw new Error('Đây là database online. Thêm --allow-remote nếu thật sự muốn sửa dữ liệu trên đó.');
  await mongoose.connect(uri);
  await fixComparisonPosts({ dryRun: process.argv.includes('--dry-run') });
  await mongoose.disconnect();
}

if (require.main === module) main().catch(async (e) => { console.error(e.message); await mongoose.disconnect(); process.exit(1); });
module.exports = { fixComparisonPosts };
