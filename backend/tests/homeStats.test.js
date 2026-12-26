// KAN-47 (TS_092): số liệu trang chủ lấy từ dữ liệu thật
require('./setup');
const request = require('supertest');
const app = require('../app');
const Product = require('../models/Product');
const Review = require('../models/Review');
const Category = require('../models/Category');
const User = require('../models/User');

describe('TS_092 (KAN-47) - GET /api/products/home-stats', () => {
  it('đếm sản phẩm đang bán và tính điểm đánh giá trung bình thật', async () => {
    const cat = await Category.create({ name: 'Phụ kiện', slug: 'phu-kien' });
    const mk = (i, isActive = true) => Product.create({ title: `SP ${i}`, slug: `sp-${i}`, categoryId: cat._id, price: 100000, isActive, variants: [{ color: 'Đen', price: 100000 }] });
    const [a, b, hidden] = [await mk(1), await mk(2), await mk(3, false)];
    const u = await User.create({ displayName: 'K', email: 'k-092@example.com', password: 'customer123' });
    await Review.create([{ userId: u._id, productId: a._id, displayName: 'K', rating: 5 }, { userId: u._id, productId: b._id, displayName: 'K', rating: 2 }, { userId: u._id, productId: b._id, displayName: 'K', rating: 4 }, { userId: u._id, productId: hidden._id, displayName: 'K', rating: 1 }]);
    const res = await request(app).get('/api/products/home-stats');
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toEqual({ productCount: 2, ratingAverage: 3.7, ratingCount: 3 });
  });
});
