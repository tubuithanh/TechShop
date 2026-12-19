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
