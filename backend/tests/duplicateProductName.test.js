// KAN-36 (TS_081): không cho 2 sản phẩm khác nhau trùng tên
require('./setup');
const request = require('supertest');
const app = require('../app');
const Category = require('../models/Category');
const Admin = require('../models/Admin');
const { generateProducts } = require('../seed/generateProducts');

async function setup() {
  const category = await Category.create({ name: 'Phụ kiện', slug: 'phu-kien' });
  await Admin.create({ name: 'Admin', email: 'admin-081@example.com', password: 'admin123', role: 'admin' });
  const token = (await request(app).post('/api/auth/login').send({ email: 'admin-081@example.com', password: 'admin123' })).body.accessToken;
  const create = (title) => request(app).post('/api/products').set('Authorization', `Bearer ${token}`)
    .send({ title, categoryId: category._id, variants: [{ color: 'Đen', price: 500000 }] });
  const update = (id, body) => request(app).put(`/api/products/${id}`).set('Authorization', `Bearer ${token}`).send(body);
  return { create, update };
}

describe('TS_081 (KAN-36) - tên sản phẩm trùng', () => {
  it('seed không còn 2 sản phẩm cùng tên', () => {
    const any = new Proxy({}, { get: () => 'x' });
    const titles = generateProducts({ categoryIdBySlug: any, brandIdByName: any, categoryLabelBySlug: any }).map((p) => p.title);
    expect(titles.length).toBeGreaterThan(0);
    const seen = new Set();
    const dups = titles.filter((t) => (seen.has(t.toLowerCase()) ? true : (seen.add(t.toLowerCase()), false)));
    expect(dups).toEqual([]);
  });

  it('tạo sản phẩm trùng tên (khác hoa thường / khoảng trắng) -> 409 tiếng Việt', async () => {
    const { create } = await setup();
    expect((await create('Sạc dự phòng Xiaomi 20000mAh')).statusCode).toBe(201);
    const dup = await create('  sạc dự phòng  XIAOMI 20000mAh ');
    expect(dup.statusCode).toBe(409);
    expect(dup.body.message).toMatch(/Đã có sản phẩm tên "Sạc dự phòng Xiaomi 20000mAh"/);
    expect((await create('Sạc dự phòng Baseus 20000mAh')).statusCode).toBe(201);
  });

  it('đổi tên trùng sản phẩm khác -> 409; giữ tên của chính nó vẫn lưu được', async () => {
    const { create, update } = await setup();
    const a = (await create('Chuột M331')).body.data;
    const b = (await create('Chuột MX Master 3S')).body.data;
    expect((await update(b._id, { title: 'chuột m331' })).statusCode).toBe(409);
    expect((await update(a._id, { title: 'Chuột M331' })).statusCode).toBe(200);
  });
});
