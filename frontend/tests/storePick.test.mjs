// Kiểm thử chọn sẵn chi nhánh ở trang Thanh toán (KAN-34 / TS_079). Chạy: node --test frontend/tests/storePick.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { pickDefaultStore, sameProvince, normalizeProvince } from '../src/utils/storePick.js';

// Danh sách như API /api/cart/stores trả về: chi nhánh đủ hàng lên đầu, cùng nhóm thì theo tên
const stores = [
  { _id: 'caugiay', name: 'TechShop Cầu Giấy', city: 'Hà Nội', enough: true },
  { _id: 'haichau', name: 'TechShop Hải Châu', city: 'Đà Nẵng', enough: true },
  { _id: 'quan1', name: 'TechShop Quận 1', city: 'TP. Hồ Chí Minh', enough: true },
  { _id: 'thuduc', name: 'TechShop Thủ Đức', city: 'TP. Hồ Chí Minh', enough: false }
];

test('TS_079: địa chỉ nhận ở TP.HCM -> chọn sẵn chi nhánh TP.HCM đủ hàng, không phải Cầu Giấy', () => {
  assert.equal(pickDefaultStore(stores, { city: 'TP. Hồ Chí Minh' }), 'quan1');
  assert.equal(pickDefaultStore(stores, { city: 'Hồ Chí Minh' }), 'quan1');
  assert.equal(pickDefaultStore(stores, { city: 'tp hcm' }), 'quan1');
});

test('TS_079: ưu tiên chi nhánh khách đã chọn khi thêm vào giỏ', () => {
  assert.equal(pickDefaultStore(stores, { cartStoreId: 'haichau', city: 'TP. Hồ Chí Minh' }), 'haichau');
});

test('Chi nhánh đã chọn khi thêm giỏ nhưng nay thiếu hàng -> bỏ qua, dùng chi nhánh cùng tỉnh', () => {
  assert.equal(pickDefaultStore(stores, { cartStoreId: 'thuduc', city: 'TP. Hồ Chí Minh' }), 'quan1');
});

test('Khách tự đổi chi nhánh ở trang Thanh toán -> giữ lựa chọn đó', () => {
  assert.equal(pickDefaultStore(stores, { current: 'caugiay', cartStoreId: 'quan1', city: 'TP. Hồ Chí Minh' }), 'caugiay');
});

test('Không có thông tin gì -> như cũ: chi nhánh đủ hàng đầu tiên; không chi nhánh nào đủ -> chi nhánh đầu', () => {
  assert.equal(pickDefaultStore(stores, {}), 'caugiay');
  assert.equal(pickDefaultStore(stores.map((s) => ({ ...s, enough: false })), { city: 'TP. Hồ Chí Minh' }), 'caugiay');
  assert.equal(pickDefaultStore([], {}), '');
});

test('So khớp tên tỉnh bỏ dấu / tiền tố', () => {
  assert.equal(normalizeProvince('Thành phố Hà Nội'), 'ha noi');
  assert.ok(sameProvince('Đà Nẵng', 'TP. Da Nang'));
  assert.ok(!sameProvince('Hà Nội', 'TP. Hồ Chí Minh'));
  assert.ok(!sameProvince('', ''));
});
