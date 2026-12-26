// KAN-47 (TS_092) + KAN-51 (TS_096): trang chủ không còn số liệu / cam kết gán cố định. Chạy: node --test frontend/tests/storePolicy.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SERVICE_PROMISES, RETURN_DAYS, INNER_CITY_DELIVERY } from '../src/utils/storePolicy.js';

// bỏ chú thích (chú thích có nhắc lại nội dung cũ để giải thích lỗi)
const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');

test('cam kết trang chủ khớp chính sách', () => {
  assert.equal(SERVICE_PROMISES.returns.desc, `Đổi mới miễn phí ${RETURN_DAYS} ngày`);
  assert.equal(SERVICE_PROMISES.shipping.desc, `Nội thành ${INNER_CITY_DELIVERY}`);
  assert.equal(SERVICE_PROMISES.warranty.desc, 'Lên đến 36 tháng');
  const home = read('pages/HomePage.jsx');
  for (const old of ['Nội thành trong 2 giờ', 'Trong vòng 7 ngày', 'Lên đến 24 tháng']) assert.ok(!home.includes(old), old);
  // trang chính sách dùng cùng hằng số
  const policy = read('pages/PolicyPages.jsx');
  assert.match(policy, /RETURN_DAYS/);
  assert.match(policy, /INNER_CITY_DELIVERY/);
  assert.ok(!/\b30 ngày|1–2 ngày làm việc/.test(policy));
});

test('ô thống kê lấy số thật từ API, không gán 1000 / 4.6', () => {
  const home = read('pages/HomePage.jsx');
  assert.ok(!/value: 1000\b/.test(home));
  assert.ok(!/value: 4\.6\b/.test(home));
  assert.match(home, /getHomeStats/);
});

// KAN-60: trang chi tiết sản phẩm cam kết giống chính sách (phí giao theo ngưỡng, thời gian giao, mốc bảo hành)
test('KAN-60: trang sản phẩm không hứa trái chính sách', async () => {
  const { shippingPromise, OTHER_AREA_DELIVERY, WARRANTY_START_TEXT } = await import('../src/utils/storePolicy.js');
  const cfg = { freeShippingThreshold: 5000000, defaultShippingFee: 30000 };
  assert.equal(shippingPromise(2040000, cfg, 3), 'Miễn phí giao hàng cho đơn từ 5.000.000đ (phí giao tiêu chuẩn 30.000đ), hoặc nhận miễn phí tại 3 cửa hàng');
  assert.match(shippingPromise(23410000, cfg, 3), /^Miễn phí giao hàng tận nơi \(đơn từ 5\.000\.000đ\)/);
  assert.match(shippingPromise(500000, { freeShippingThreshold: 0, defaultShippingFee: 30000 }), /^Phí giao hàng tận nơi 30\.000đ/);
  const detail = read('pages/ProductDetailPage.jsx');
  assert.ok(!detail.includes('Miễn phí giao hàng tận nơi hoặc nhận tại'), 'không còn hứa miễn phí giao cố định');
  assert.ok(!/'ngày mua'/.test(detail));
  assert.equal(WARRANTY_START_TEXT, 'ngày giao hàng thành công');
  const badge = read('components/ExpressBadge.jsx');
  assert.ok(!badge.includes('1 - 3 ngày toàn quốc'));
  assert.equal(OTHER_AREA_DELIVERY, '3–5 ngày làm việc');
});
