// KAN-45 (TS_090): giá theo cấu hình trong cùng dòng máy
require('./setup');
const request = require('supertest');
const app = require('../app');
const Admin = require('../models/Admin');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Brand = require('../models/Brand');
const { parseConfig, findConfigPriceInversions } = require('../utils/configPricing');
const { fixConfigPrices } = require('../seed/fixConfigPrices');
const { generateProducts } = require('../seed/generateProducts');

describe('TS_090 (KAN-45) - giá ngược cấu hình', () => {
  it('đọc cấu hình từ tên sản phẩm', () => {
    expect(parseConfig('Katana 15 32GB/1TB SSD')).toMatchObject({ model: 'Katana 15', ram: 32, storage: 1024 });
    expect(parseConfig('Odyssey G5 27 inch')).toMatchObject({ model: 'Odyssey G5', size: 27 });
    expect(parseConfig('iPhone 15 Pro Max')).toBeNull();
  });

  it('dữ liệu mẫu mới: giá tăng dần theo cấu hình trong mọi dòng máy', () => {
    const fakeIds = new Proxy({}, { get: (_, k) => `id-${String(k)}` });
    const products = generateProducts({ categoryIdBySlug: fakeIds, brandIdByName: fakeIds, categoryLabelBySlug: fakeIds })
      .map((p) => ({ ...p, _id: p.slug, effectivePrice: Math.min(...p.variants.map((v) => v.salePrice || v.price)) }));
    expect(products.filter((p) => parseConfig(p.title)).length).toBeGreaterThan(50);
    expect(findConfigPriceInversions(products)).toEqual([]);
  });

  it('API cảnh báo cho admin + script sửa giá đưa về 0 cặp ngược giá', async () => {
    const cat = await Category.create({ name: 'Laptop', slug: 'laptop' });
    const brand = await Brand.create({ name: 'MSI' });
    const mk = (cfg, price) => Product.create({ title: `Katana 15 ${cfg}`, slug: `katana-15-${cfg.replace(/\W+/g, '-').toLowerCase()}`, categoryId: cat._id, brandId: brand._id, price, variants: [{ color: 'Đen', price }] });
    await mk('8GB/256GB SSD', 59650000);
    await mk('16GB/512GB SSD', 30000000);
    await mk('32GB/1TB SSD', 32580000);
    await Admin.create({ name: 'Admin', email: 'admin-090@example.com', password: 'admin123', role: 'admin' });
    const token = (await request(app).post('/api/auth/login').send({ email: 'admin-090@example.com', password: 'admin123' })).body.accessToken;
    const check = () => request(app).get('/api/products/admin/config-price-check').set('Authorization', `Bearer ${token}`);
    const before = await check();
    expect(before.statusCode).toBe(200);
    expect(before.body.data.count).toBe(2); // 16GB/512GB và 32GB/1TB đều rẻ hơn 8GB/256GB
    expect((await request(app).get('/api/products/admin/config-price-check')).statusCode).toBe(401); // khách không xem được

    const r = await fixConfigPrices({ log: () => {} });
    expect([r.before, r.after]).toEqual([2, 0]);
    const prices = (await Product.find().sort({ price: 1 }).lean()).map((p) => p.title.replace('Katana 15 ', ''));
    expect(prices).toEqual(['8GB/256GB SSD', '16GB/512GB SSD', '32GB/1TB SSD']);
    expect((await check()).body.data.count).toBe(0);
  });
});
