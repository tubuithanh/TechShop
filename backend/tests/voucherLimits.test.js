// KAN-48 (TS_093): giới hạn mức giảm của mã giảm giá
require('./setup');
const request = require('supertest');
const app = require('../app');
const Admin = require('../models/Admin');

describe('TS_093 (KAN-48) - giới hạn giá trị mã giảm giá', () => {
  it('chặn mã cố định quá 50 triệu và "giảm tối đa" 0đ; mức hợp lệ vẫn tạo được', async () => {
    await Admin.create({ name: 'Admin', email: 'admin-093@example.com', password: 'admin123', role: 'admin' });
    const token = (await request(app).post('/api/auth/login').send({ email: 'admin-093@example.com', password: 'admin123' })).body.accessToken;
    const base = { startDate: new Date().toISOString(), endDate: new Date(Date.now() + 7 * 864e5).toISOString() };
    const post = (body) => request(app).post('/api/vouchers').set('Authorization', `Bearer ${token}`).send({ ...base, ...body });

    const huge = await post({ code: 'HUGE1', discountType: 'fixed', discountValue: 1e12 });
    expect(huge.statusCode).toBe(400);
    expect(huge.body.message).toBe('Mức giảm tối đa 50.000.000đ');
    expect((await post({ code: 'SHIP1', discountType: 'shipping', discountValue: 50000001 })).statusCode).toBe(400);
    const zeroCap = await post({ code: 'ZERO1', discountType: 'percent', discountValue: 10, maxDiscountAmount: 0 });
    expect(zeroCap.statusCode).toBe(400);
    expect(zeroCap.body.message).toMatch(/Giảm tối đa phải từ 1\.000đ đến 50\.000\.000đ/);

    expect((await post({ code: 'OK50TR', discountType: 'fixed', discountValue: 50000000 })).statusCode).toBe(201);
    expect((await post({ code: 'OKPCT', discountType: 'percent', discountValue: 10, maxDiscountAmount: 500000 })).statusCode).toBe(201);
    expect((await post({ code: 'OKNOCAP', discountType: 'percent', discountValue: 10 })).statusCode).toBe(201); // để trống = không giới hạn
  });
});
