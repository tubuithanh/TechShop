// Danh mục bán tại quầy: chi nhánh có hơn 500 phiên bản còn hàng vẫn tìm thấy sản phẩm (trước đây bị cắt ở 500 dòng tồn kho)
require('./setup');
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const Admin = require('../models/Admin');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Store = require('../models/Store');
const Inventory = require('../models/StoreInventory');

test('POSC-1: tìm được sản phẩm nằm sau 500 dòng tồn kho đầu tiên', async () => {
  const category = await Category.create({ name: 'Test', slug: `t-${Math.random()}` });
  const store = await Store.create({ name: 'Store POSC' });
  // 520 dòng tồn kho của sản phẩm không còn tồn tại (chiếm chỗ) + 1 sản phẩm thật tạo sau cùng
  await Inventory.insertMany(Array.from({ length: 520 }, () => ({ storeId: store._id, productId: new mongoose.Types.ObjectId(), variantId: new mongoose.Types.ObjectId(), stock: 1 })));
  const product = await Product.create({ title: 'Máy Ảnh Hiếm', slug: `p-${Math.random()}`, categoryId: category._id, price: 1, variants: [{ color: 'Black', price: 1000000 }] });
  await Inventory.create({ storeId: store._id, productId: product._id, variantId: product.variants[0]._id, stock: 3 });
  await Admin.create({ name: 'Admin', email: 'admin-posc@qa.test', password: 'abc12345', role: 'admin' });
  const token = (await request(app).post('/api/auth/login').send({ email: 'admin-posc@qa.test', password: 'abc12345' })).body.accessToken;

  const get = (q) => request(app).get('/api/orders/pos/catalog').query({ storeId: String(store._id), ...(q ? { q } : {}) }).set('Authorization', `Bearer ${token}`);
  const all = await get();
  expect(all.status).toBe(200);
  expect(all.body.data.map((r) => r.title)).toEqual(['Máy Ảnh Hiếm']);
  expect((await get('may anh')).body.data).toHaveLength(1); // tìm không dấu
  expect((await get('khong co')).body.data).toHaveLength(0);
});
