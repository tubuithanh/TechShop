// utils/productRating.js - đồng bộ số sao trung bình / số đánh giá lưu trên sản phẩm (SỬA LỖI KAN-46 / TS_091)
// ratingAverage / ratingCount trên Product dùng để hiển thị nhanh ở thẻ sản phẩm, đầu trang chi tiết, sắp xếp "đánh giá cao".
// Trước đây chỉ tính lại khi khách tạo / sửa đánh giá qua API; đánh giá thêm theo đường khác (VD script tạo đánh giá
// của khách mua tại quầy) không cập nhật -> 8/25 sản phẩm ghi "17 đánh giá" trong khi phần đánh giá có 19.
// Nay model Review tự gọi hàm này sau mọi lần thêm / sửa / xóa đánh giá (models/Review.js).
const mongoose = require('mongoose');

const round1 = (n) => Math.round((n || 0) * 10) / 10; // làm tròn 1 chữ số thập phân, giống phần tổng quan đánh giá

// Tính lại cho 1 hoặc nhiều sản phẩm (cùng cách đếm với GET /api/products/:id/reviews: mọi đánh giá của sản phẩm)
async function recomputeProductRatings(productIds) {
  const ids = [...new Set([].concat(productIds || []).filter(Boolean).map(String))]
    .filter((id) => mongoose.isValidObjectId(id))
    .map((id) => new mongoose.Types.ObjectId(id));
  if (!ids.length) return 0;
  const stats = await mongoose.model('Review').aggregate([
    { $match: { productId: { $in: ids } } },
    { $group: { _id: '$productId', avg: { $avg: '$rating' }, count: { $sum: 1 } } }
  ]);
  const byId = new Map(stats.map((s) => [String(s._id), s]));
  await mongoose.model('Product').bulkWrite(ids.map((id) => {
    const s = byId.get(String(id));
    return { updateOne: { filter: { _id: id }, update: { $set: { ratingAverage: s ? round1(s.avg) : 0, ratingCount: s ? s.count : 0 } } } };
  }));
  return ids.length;
}

// Tìm các sản phẩm đang lệch so với đánh giá thực tế; fix = true thì sửa luôn. Trả danh sách sản phẩm lệch.
async function syncAllProductRatings({ fix = false } = {}) {
  const stats = await mongoose.model('Review').aggregate([{ $group: { _id: '$productId', avg: { $avg: '$rating' }, count: { $sum: 1 } } }]);
  const byId = new Map(stats.map((s) => [String(s._id), s]));
  const products = await mongoose.model('Product').find({}).select('title ratingAverage ratingCount').lean();
  const mismatched = [];
  for (const p of products) {
    const s = byId.get(String(p._id));
    const actual = { ratingAverage: s ? round1(s.avg) : 0, ratingCount: s ? s.count : 0 };
    if ((p.ratingAverage || 0) !== actual.ratingAverage || (p.ratingCount || 0) !== actual.ratingCount) {
      mismatched.push({ _id: p._id, title: p.title, stored: { ratingAverage: p.ratingAverage || 0, ratingCount: p.ratingCount || 0 }, actual });
    }
  }
  if (fix && mismatched.length) {
    await mongoose.model('Product').bulkWrite(mismatched.map((m) => ({ updateOne: { filter: { _id: m._id }, update: { $set: m.actual } } })));
  }
  return { total: products.length, mismatched };
}

module.exports = { recomputeProductRatings, syncAllProductRatings };
