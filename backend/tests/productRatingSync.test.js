// KAN-46 (TS_091): số sao / số đánh giá trên sản phẩm luôn khớp phần đánh giá, kể cả khi đánh giá thêm ngoài API
require('./setup');
const request = require('supertest');
const app = require('../app');
const Product = require('../models/Product');
const Review = require('../models/Review');
const Category = require('../models/Category');
const User = require('../models/User');
const { syncAllProductRatings } = require('../utils/productRating');

async function makeProduct() {
  const cat = await Category.create({ name: 'Phụ kiện', slug: `phu-kien-${Date.now()}` });
  const n = Date.now() + Math.random();
  return Product.create({ title: `Chuột M331 ${n}`, slug: `chuot-m331-${String(n).replace('.', '')}`, categoryId: cat._id, price: 2290000, variants: [{ color: 'Đen', price: 2290000 }] });
}
const makeUser = (i) => User.create({ displayName: `Khách ${i}`, email: `rating${i}-${Date.now()}@example.com`, password: 'customer123' });

describe('TS_091 (KAN-46) - đồng bộ số sao, số đánh giá', () => {
  it('tạo / sửa / xóa đánh giá ngoài API (script, quản trị) đều cập nhật sản phẩm', async () => {
    const p = await makeProduct();
    const [u1, u2, u3] = await Promise.all([makeUser(1), makeUser(2), makeUser(3)]);
    await Review.create({ userId: u1._id, productId: p._id, displayName: 'A', rating: 5 }); // như script đánh giá tại quầy
    await Review.insertMany([{ userId: u2._id, productId: p._id, displayName: 'B', rating: 3 }]);
    let fresh = await Product.findById(p._id).lean();
    expect([fresh.ratingAverage, fresh.ratingCount]).toEqual([4, 2]);

    const r3 = await Review.create({ userId: u3._id, productId: p._id, displayName: 'C', rating: 1 });
    r3.rating = 4; await r3.save();
    fresh = await Product.findById(p._id).lean();
    expect([fresh.ratingAverage, fresh.ratingCount]).toEqual([4, 3]);

    await Review.deleteOne({ _id: r3._id });
    await Review.deleteMany({ userId: u2._id });
    fresh = await Product.findById(p._id).lean();
    expect([fresh.ratingAverage, fresh.ratingCount]).toEqual([5, 1]);

    // số trên sản phẩm = tổng hợp ở phần đánh giá
    const res = await request(app).get(`/api/products/${p._id}/reviews`);
    expect(res.body.summary.count).toBe(fresh.ratingCount);
    expect(res.body.summary.average).toBe(fresh.ratingAverage);
  });

  it('script đồng bộ sửa dữ liệu đang lệch', async () => {
    const p = await makeProduct();
    const u = await makeUser(9);
    await Review.collection.insertMany([{ userId: u._id, productId: p._id, displayName: 'X', rating: 4 }, { userId: u._id, productId: p._id, displayName: 'Y', rating: 5 }]); // ghi thẳng, bỏ qua model
    let report = await syncAllProductRatings();
    expect(report.mismatched.map((m) => m.actual)).toEqual([{ ratingAverage: 4.5, ratingCount: 2 }]);
    await syncAllProductRatings({ fix: true });
    report = await syncAllProductRatings();
    expect(report.mismatched).toEqual([]);
  });
});
