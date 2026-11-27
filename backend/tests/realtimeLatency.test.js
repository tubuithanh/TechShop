// M10 – Độ trễ cập nhật thời gian thực: từ lúc nhân viên gửi yêu cầu đổi trạng thái đơn
// đến lúc trình duyệt của khách nhận sự kiện Socket.IO "order:statusUpdated". Mục tiêu: p95 ≤ 2 giây.
require('./setup');
const http = require('http');
const request = require('supertest');
const { io: ioClient } = require('socket.io-client');
const app = require('../app');
const Admin = require('../models/Admin');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Store = require('../models/Store');
const StoreInventory = require('../models/StoreInventory');
const { attachSocket } = require('../utils/socketServer');
const { flushEmails } = require('../utils/notifyEmail');
const { registerUser } = require('./helpers');

const RUNS = 20; // số lần đo
let server, url, sock;
beforeAll(async () => {
  server = http.createServer(app);
  attachSocket(server, app);
  await new Promise((r) => server.listen(0, r));
  url = `http://localhost:${server.address().port}`;
});
afterAll(async () => {
  if (sock) sock.close();
  await flushEmails();
  app.get('io').close();
  await new Promise((r) => server.close(r));
});

const auth = (req, token) => req.set('Authorization', `Bearer ${token}`);

test('TC-M10: khách nhận cập nhật trạng thái đơn qua Socket.IO trong ≤ 2 giây (p95)', async () => {
  const category = await Category.create({ name: 'Điện thoại', slug: 'dien-thoai' });
  const product = await Product.create({ title: 'Máy đo trễ', slug: 'may-do-tre', categoryId: category._id, price: 1, variants: [{ color: 'Đen', price: 1000 }] });
  const store = await Store.create({ name: 'CN đo trễ' });
  const variantId = product.variants[0]._id;
  await StoreInventory.create({ storeId: store._id, productId: product._id, variantId, stock: RUNS + 5 });
  const customer = (await registerUser()).body.accessToken;
  await Admin.create({ name: 'Admin', email: 'admin-m10@example.com', password: 'admin123', role: 'admin' });
  const admin = (await request(app).post('/api/auth/login').send({ email: 'admin-m10@example.com', password: 'admin123' })).body.accessToken;

  sock = await new Promise((resolve) => {
    const c = ioClient(url, { auth: { token: customer }, transports: ['websocket'], reconnection: false });
    c.on('connect', () => setTimeout(() => resolve(c), 100)); // chờ server xếp phòng xong
  });

  const latencies = [];
  for (let i = 0; i < RUNS; i++) {
    await auth(request(app).post('/api/cart/items'), customer).send({ productId: product._id, variantId, quantity: 1 });
    const order = (await auth(request(app).post('/api/orders'), customer).send({
      storeId: store._id, deliveryMethod: 'store_pickup', paymentMode: 'cod', deliveryAddress: { fullName: 'Test', phone: '0900000000' }
    })).body.data;

    const received = new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('Quá 5 giây không nhận được sự kiện')), 5000);
      const onEvt = (d) => { if (String(d.orderId) === String(order._id)) { clearTimeout(t); sock.off('order:statusUpdated', onEvt); resolve(performance.now()); } };
      sock.on('order:statusUpdated', onEvt);
    });
    const start = performance.now(); // bắt đầu tính: nhân viên bấm "xác nhận"
    await auth(request(app).put(`/api/orders/${order._id}/status`), admin).send({ status: 'confirmed' });
    latencies.push((await received) - start);
  }

  const s = [...latencies].sort((a, b) => a - b);
  const p95 = s[Math.ceil(0.95 * s.length) - 1];
  const median = s[Math.floor(s.length / 2)];
  console.log(`[M10] ${RUNS} lần – trung vị ${median.toFixed(1)} ms, p95 ${p95.toFixed(1)} ms, lớn nhất ${s[s.length - 1].toFixed(1)} ms`);
  expect(p95).toBeLessThanOrEqual(2000);
}, 120000);
