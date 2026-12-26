// KAN-49 (TS_094) nhãn hàng + KAN-50 (TS_095) danh mục: kiểm tra tên rỗng, quá dài, gần trùng
require('./setup');
const request = require('supertest');
const app = require('../app');
const Admin = require('../models/Admin');
const Brand = require('../models/Brand');
const { nameKey, nameError } = require('../utils/nameRules');

async function adminToken() {
  await Admin.create({ name: 'Admin', email: 'admin-094@example.com', password: 'admin123', role: 'admin' });
  return (await request(app).post('/api/auth/login').send({ email: 'admin-094@example.com', password: 'admin123' })).body.accessToken;
}

describe('TS_094 / TS_095 - tên nhãn hàng, danh mục', () => {
  it('khóa so trùng bỏ dấu câu, hoa thường, khoảng trắng', () => {
    for (const n of ['ASUS!', 'A.S.U.S', 'Asus-', ' asus ']) expect(nameKey(n)).toBe('asus');
    expect(nameKey('Điện thoại!')).toBe(nameKey('Dien thoai'));
    expect(nameError(' ', 'nhãn hàng')).toBe('Vui lòng nhập tên nhãn hàng');
    expect(nameError('X'.repeat(101), 'danh mục')).toBe('Tên danh mục phải từ 2 đến 100 ký tự');
    expect(nameError('!!', 'nhãn hàng')).toBe('Tên nhãn hàng phải có chữ hoặc số');
    expect(nameError('LG', 'nhãn hàng')).toBeNull();
  });

  it('nhãn hàng: chặn rỗng, 300 ký tự, gần trùng; tên hợp lệ vẫn tạo / sửa được', async () => {
    const token = await adminToken();
    const post = (name) => request(app).post('/api/brands').set('Authorization', `Bearer ${token}`).send({ name });
    await Brand.create({ name: 'ASUS' });
    expect((await post(' ')).body.message).toBe('Vui lòng nhập tên nhãn hàng');
    expect((await post('X'.repeat(300))).statusCode).toBe(400);
    for (const n of ['ASUS!', 'A.S.U.S', 'Asus-']) {
      const r = await post(n);
      expect([n, r.statusCode]).toEqual([n, 409]);
    }
    const ok = await post('  Lenovo  ');
    expect(ok.statusCode).toBe(201);
    expect(ok.body.data.name).toBe('Lenovo');
    const rename = await request(app).put(`/api/brands/${ok.body.data._id}`).set('Authorization', `Bearer ${token}`).send({ name: 'asus.' });
    expect(rename.statusCode).toBe(409);
    expect((await request(app).put(`/api/brands/${ok.body.data._id}`).set('Authorization', `Bearer ${token}`).send({ name: 'Lenovo' })).statusCode).toBe(200);
  });

  it('danh mục: tên rỗng báo tiếng Việt, không còn "Category validation failed"', async () => {
    const token = await adminToken();
    const post = (name) => request(app).post('/api/categories').set('Authorization', `Bearer ${token}`).send({ name });
    for (const n of ['', ' ', undefined]) {
      const r = await post(n);
      expect(r.statusCode).toBe(400);
      expect(r.body.message).toBe('Vui lòng nhập tên danh mục');
    }
    expect((await post('X'.repeat(300))).body.message).toBe('Tên danh mục phải từ 2 đến 100 ký tự');
    expect((await post('Điện thoại')).statusCode).toBe(201);
    expect((await post('Dien-thoai!')).statusCode).toBe(409);
  });
});
