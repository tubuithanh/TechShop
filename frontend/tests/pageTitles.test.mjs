// Kiểm thử tiêu đề tab theo trang (KAN-37 / TS_082). Chạy: node --test frontend/tests/pageTitles.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { titleForPath } from '../src/utils/pageTitles.js';
import { pageTitle } from '../src/utils/siteHead.js';

test('TS_082: mỗi trang có tên riêng', () => {
  assert.equal(titleForPath('/products'), 'Sản phẩm');
  assert.equal(titleForPath('/cart'), 'Giỏ hàng');
  assert.equal(titleForPath('/login'), 'Đăng nhập');
  assert.equal(titleForPath('/register'), 'Đăng ký tài khoản');
  assert.equal(titleForPath('/account/orders'), 'Đơn hàng của tôi');
  assert.equal(titleForPath('/account/orders/abc123'), 'Chi tiết đơn hàng');
  assert.equal(titleForPath('/admin/vouchers'), 'Quản trị - Mã giảm giá');
});

test('Đường dẫn có tham số / dấu "/" cuối được so khớp đúng', () => {
  assert.equal(titleForPath('/products/can-dien-tu-mi-smart-scale-0260'), 'Chi tiết sản phẩm');
  assert.equal(titleForPath('/cart/'), 'Giỏ hàng');
  assert.equal(titleForPath('/tin-tuc/bai-viet-1'), 'Tin tức');
});

test('Trang chủ và trang chưa khai báo dùng tiêu đề mặc định của website', () => {
  assert.equal(titleForPath('/'), null);
  assert.equal(titleForPath('/khong-co-trang-nay'), null);
});

test('Định dạng "Tên trang | Tên website"', () => {
  assert.equal(pageTitle('Giỏ hàng', { siteName: 'TechShop' }), 'Giỏ hàng | TechShop');
  assert.equal(pageTitle('Đăng nhập', {}), 'Đăng nhập | TechShop');
});
