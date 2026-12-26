// KAN-40 (TS_085) mã giảm phí vận chuyển, KAN-41 (TS_086) mã chỉ dùng cuối tuần, KAN-42 (TS_087) mã chỉ cho đơn đầu tiên,
// KAN-43 (TS_088) thông báo đơn tối thiểu đúng định dạng VNĐ
require('./setup');
const request = require('supertest');
const app = require('../app');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Store = require('../models/Store');
const StoreInventory = require('../models/StoreInventory');
const Voucher = require('../models/Voucher');
const Order = require('../models/Order');
const { registerUser } = require('./helpers');
const { vnWeekday, weekdayError, weekdayLabel, parseWeekdays } = require('../utils/voucherRules');

const auth = (req, token) => req.set('Authorization', `Bearer ${token}`);
const DAY = 864e5;
const running = { startDate: new Date(Date.now() - DAY), endDate: new Date(Date.now() + 30 * DAY) };

async function setup() {
  const reg = await registerUser();
  const cat = await Category.create({ name: 'Phụ kiện', slug: `pk-${Date.now()}` });
  const product = await Product.create({ title: 'Cân điện tử', slug: `can-${Date.now()}`, categoryId: cat._id, price: 1, variants: [{ color: 'Xám', price: 330000 }] });
  const store = await Store.create({ name: 'CN test' });
  await StoreInventory.create({ storeId: store._id, productId: product._id, variantId: product.variants[0]._id, stock: 100 });
  const token = reg.body.accessToken;
  await auth(request(app).post('/api/cart/items'), token).send({ productId: product._id, variantId: product.variants[0]._id, quantity: 10 }); // 3.300.000đ
  const quote = (voucherCode, deliveryMethod = 'home_delivery') =>
    auth(request(app).post('/api/orders/quote'), token).send({ storeId: store._id, deliveryMethod, voucherCode });
  return { token, userId: reg.body.user._id, quote, storeId: store._id };
}

describe('Điều kiện mã giảm giá (KAN-40 / 41 / 42 / 43)', () => {
  test('TS_085 (KAN-40): FREESHIP giảm phí vận chuyển, không trừ vào tiền hàng khi phí ship 0đ', async () => {
    const c = await setup();
    await Voucher.create({ code: 'FREESHIP', description: 'Giảm 30.000đ phí vận chuyển', discountType: 'shipping', discountValue: 30000, perCustomerLimit: 0, ...running });
    const pickup = await c.quote('FREESHIP', 'store_pickup'); // phí ship 0đ
    expect(pickup.statusCode).toBe(400);
    expect(pickup.body.message).toBe('Đơn hàng không có phí vận chuyển nên không áp dụng được mã giảm phí vận chuyển');
    const home = await c.quote('FREESHIP', 'home_delivery'); // phí ship 30.000đ
    expect(home.statusCode).toBe(200);
    expect(home.body.data.shippingFee).toBe(30000);
    expect(home.body.data.voucherDiscount).toBe(30000);
    expect(home.body.data.grandTotal).toBe(3300000); // tiền hàng giữ nguyên, chỉ miễn phí ship
    expect(home.body.data.items.every((i) => i.discountAmount === 0)).toBe(true); // không giảm vào từng dòng hàng
    // Mức giảm lớn hơn phí ship -> chỉ giảm bằng phí ship
    await Voucher.updateOne({ code: 'FREESHIP' }, { discountValue: 50000 });
    const capped = await c.quote('FREESHIP');
    expect(capped.body.data.voucherDiscount).toBe(30000);
    expect(capped.body.data.grandTotal).toBe(3300000);
    // Gợi ý mã: nhận tại cửa hàng thì không gợi ý FREESHIP
    const sugPickup = await auth(request(app).get(`/api/vouchers/suggest?storeId=${c.storeId}&deliveryMethod=store_pickup`), c.token);
    expect(sugPickup.body.data.eligible.map((v) => v.code)).not.toContain('FREESHIP');
    const sugHome = await auth(request(app).get(`/api/vouchers/suggest?storeId=${c.storeId}&deliveryMethod=home_delivery`), c.token);
    expect(sugHome.body.data.eligible.find((v) => v.code === 'FREESHIP').amount).toBe(30000);
  });

  test('TS_086 (KAN-41): CUOITUAN3 chỉ dùng Thứ 7, Chủ nhật (giờ Việt Nam)', async () => {
    // Thứ Sáu 18/12/2026 23:30 giờ VN = 16:30 UTC; Thứ 7 19/12/2026 00:30 giờ VN = 18/12 17:30 UTC
    const v = { code: 'CUOITUAN3', weekdays: [6, 0] };
    expect(weekdayError(v, new Date('2026-12-18T16:30:00Z'))).toBe('Mã CUOITUAN3 chỉ áp dụng vào Thứ 7, Chủ nhật');
    expect(weekdayError(v, new Date('2026-12-18T17:30:00Z'))).toBeNull();
    expect(weekdayError(v, new Date('2026-12-20T10:00:00Z'))).toBeNull(); // Chủ nhật
    expect(weekdayError({ code: 'X', weekdays: [] }, new Date())).toBeNull(); // không giới hạn ngày
    expect(weekdayLabel([0, 6])).toBe('Thứ 7, Chủ nhật');
    expect(parseWeekdays([0, 1, 2, 3, 4, 5, 6]).data).toEqual([]); // đủ 7 ngày = mọi ngày
    expect(parseWeekdays([7]).error).toBeTruthy();

    const c = await setup();
    const today = vnWeekday();
    await Voucher.create({ code: 'NGAYKHAC', discountType: 'percent', discountValue: 3, maxDiscountAmount: 500000, perCustomerLimit: 0, weekdays: [(today + 1) % 7], ...running });
    await Voucher.create({ code: 'HOMNAY', discountType: 'percent', discountValue: 3, maxDiscountAmount: 500000, perCustomerLimit: 0, weekdays: [today], ...running });
    const other = await c.quote('NGAYKHAC');
    expect(other.statusCode).toBe(400);
    expect(other.body.message).toMatch(/^Mã NGAYKHAC chỉ áp dụng vào /);
    const ok = await c.quote('HOMNAY');
    expect(ok.statusCode).toBe(200);
    expect(ok.body.data.voucherDiscount).toBe(99000);
  });

  test('TS_087 (KAN-42): CHAOBAN5 chỉ áp dụng cho đơn hàng đầu tiên', async () => {
    const c = await setup();
    await Voucher.create({ code: 'CHAOBAN5', discountType: 'percent', discountValue: 5, maxDiscountAmount: 300000, perCustomerLimit: 1, firstOrderOnly: true, ...running });
    const first = await c.quote('CHAOBAN5'); // khách mới chưa có đơn
    expect(first.statusCode).toBe(200);
    expect(first.body.data.voucherDiscount).toBe(165000);
    const wallet = async () => (await auth(request(app).get('/api/vouchers/mine'), c.token)).body.data;
    expect((await wallet()).ready.map((v) => v.code)).toContain('CHAOBAN5'); // khách mới: ví hiện mã
    await Order.collection.insertOne({ userId: new (require('mongoose').Types.ObjectId)(c.userId), status: 'delivered', items: [], createdAt: new Date() }); // đã có 1 đơn
    const again = await c.quote('CHAOBAN5');
    expect(again.statusCode).toBe(400);
    expect(again.body.message).toBe('Mã chỉ áp dụng cho đơn hàng đầu tiên của khách hàng mới');
    const sug = await auth(request(app).get(`/api/vouchers/suggest?storeId=${c.storeId}`), c.token);
    expect(sug.body.data.eligible.map((v) => v.code)).not.toContain('CHAOBAN5');
    // Kiểm thử lại KAN-42: ví voucher không còn để CHAOBAN5 ở "Dùng ngay" / "Sắp hết hạn" khi khách đã có đơn
    const w = await wallet();
    expect([...w.ready, ...w.expiring, ...w.upcoming].map((v) => v.code)).not.toContain('CHAOBAN5');
  });

  test('TS_088 (KAN-43): thông báo đơn tối thiểu dùng định dạng VNĐ 10.000.000đ', async () => {
    const c = await setup();
    await Voucher.create({ code: 'GIAM300K', discountType: 'fixed', discountValue: 300000, minOrderValue: 10000000, ...running });
    const res = await c.quote('GIAM300K');
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Đơn hàng tối thiểu 10.000.000đ để áp dụng mã');
    const v = await auth(request(app).post('/api/vouchers/validate'), c.token).send({ code: 'GIAM300K', orderValue: 3300000 });
    expect(v.body.message).toBe('Đơn hàng tối thiểu 10.000.000đ để áp dụng mã này');
  });
});
