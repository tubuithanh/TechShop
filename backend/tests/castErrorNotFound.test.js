// KAN-28 (TS_021) + KAN-52 (TS_097): mã sai định dạng trên đường dẫn -> 404 "Không tìm thấy ..." tiếng Việt, không lộ stack
require('./setup');
const request = require('supertest');
const app = require('../app');
const Admin = require('../models/Admin');
const { registerUser } = require('./helpers');
const { notFoundMessageForCast } = require('../utils/validationMessage');

describe('TS_021 / TS_097 - mã sai định dạng ObjectId', () => {
  it('khách: GET /orders/abc -> 404 "Không tìm thấy đơn hàng", thêm giỏ productId "abc" -> 404', async () => {
    const token = (await registerUser()).body.accessToken;
    const order = await request(app).get('/api/orders/abc').set('Authorization', `Bearer ${token}`);
    expect(order.statusCode).toBe(404);
    expect(order.body.message).toBe('Không tìm thấy đơn hàng');
    expect(order.body.stack).toBeUndefined();
    const cart = await request(app).post('/api/cart/items').set('Authorization', `Bearer ${token}`).send({ productId: 'abc', variantId: 'abc', quantity: 1 });
    expect(cart.statusCode).toBe(404);
    expect(cart.body.message).toBe('Sản phẩm không tồn tại hoặc đã ngừng kinh doanh');
  });

  it('admin: PUT / DELETE với id "abc" trên các API quản trị -> 404 tiếng Việt', async () => {
    await Admin.create({ name: 'Admin', email: 'admin-097@example.com', password: 'admin123', role: 'admin' });
    const token = (await request(app).post('/api/auth/login').send({ email: 'admin-097@example.com', password: 'admin123' })).body.accessToken;
    const expected = { promotions: 'chương trình khuyến mãi', vouchers: 'mã giảm giá', brands: 'thương hiệu', categories: 'danh mục', products: 'sản phẩm', posts: 'bài viết' };
    for (const [res, label] of Object.entries(expected)) {
      for (const method of ['put', 'delete']) {
        const r = await request(app)[method](`/api/${res}/abc`).set('Authorization', `Bearer ${token}`).send({ name: 'x' });
        expect([res, method, r.statusCode, r.body.message]).toEqual([res, method, 404, `Không tìm thấy ${label}`]);
        expect(r.body.stack).toBeUndefined();
        expect(r.body.message).not.toMatch(/Cast to ObjectId|model/);
      }
    }
  });

  it('CastError ở trường dữ liệu khác _id không bị đổi thành 404', () => {
    expect(notFoundMessageForCast({ name: 'CastError', path: 'categoryId', message: 'x' })).toBeNull();
    expect(notFoundMessageForCast({ name: 'CastError', path: '_id', message: 'Cast to ObjectId failed for value "abc" at path "_id" for model "Order"' })).toBe('Không tìm thấy đơn hàng');
  });
});
