// Tái hiện: đặt đơn hỏa tốc bị từ chối vì dữ liệu sai (SĐT, địa chỉ, hình thức thanh toán)
// không được làm mất suất của khung giờ hỏa tốc.
process.env.ROUTING_API_URL = 'http://127.0.0.1:9';
require('./setup');
const request = require('supertest');
const app = require('../app');
const Admin = require('../models/Admin');
const Group = require('../models/PermissionGroup');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Store = require('../models/Store');
const Inventory = require('../models/StoreInventory');
const Order = require('../models/Order');
const ExpressWindow = require('../models/ExpressWindow');
const { registerUser } = require('./helpers');
const { flushEmails } = require('../utils/notifyEmail');

const auth = (r, t) => r.set('Authorization', `Bearer ${t}`);
afterEach(flushEmails);
const HOME = { lat: 10.7769, lng: 106.7009 };
const NEAR = { lat: 10.7800, lng: 106.6950 };

test('EXP-LEAK: đơn hỏa tốc bị từ chối vì dữ liệu sai không chiếm suất khung giờ', async () => {
  await Order.init();
  const category = await Category.create({ name: 'ĐT', slug: 'dt-leak' });
  const p = await Product.create({ title: 'Máy hỏa tốc', slug: 'f-leak', categoryId: category._id, price: 1, variants: [{ color: 'Đen', price: 1000000 }] });
  const store = await Store.create({ name: 'Q1', city: 'Hồ Chí Minh', ...HOME });
  await Inventory.create({ storeId: store._id, productId: p._id, variantId: p.variants[0]._id, stock: 5 });
  const g = await Group.create({ name: 'Mgr', permissions: ['deliveries.manage', 'orders.manage'] });
  await Admin.create({ name: 'QL', email: 'ql-leak@t.vn', password: 'abc12345', role: 'staff', groupIds: [g._id], storeId: store._id });
  const mgr = (await request(app).post('/api/auth/login').send({ email: 'ql-leak@t.vn', password: 'abc12345' })).body.accessToken;
  const cus = (await registerUser()).body.accessToken;
  const w = (await auth(request(app).post('/api/express/admin'), mgr).send({
    startAt: new Date(Date.now() - 60000), endAt: new Date(Date.now() + 3 * 3600000), radiusKm: 10, fee: 30000, productIds: [String(p._id)], maxOrders: 1
  })).body.data;
  await auth(request(app).post('/api/cart/items'), cus).send({ productId: p._id, variantId: p.variants[0]._id, quantity: 1 });
  const order = (addr, extra = {}) => auth(request(app).post('/api/orders'), cus).send({
    storeId: String(store._id), deliveryMethod: 'home_delivery', paymentMode: 'cod', deliveryAddress: addr, express: { ...NEAR, windowId: w._id }, ...extra
  });
  const good = { fullName: 'Khách', phone: '0912345678', addressLine1: '1 Lê Lợi', city: 'Hồ Chí Minh' };

  expect((await order({ ...good, phone: '123' })).status).toBe(400); // gõ sai SĐT
  expect((await order(good, { paymentMode: 'bitcoin' })).status).toBe(400); // hình thức thanh toán sai
  expect((await ExpressWindow.findById(w._id)).ordersCount).toBe(0); // không mất suất nào

  const ok = await order(good); // sửa lại -> đặt được suất duy nhất
  expect(ok.status).toBe(201);
  expect((await ExpressWindow.findById(w._id)).ordersCount).toBe(1);
});
