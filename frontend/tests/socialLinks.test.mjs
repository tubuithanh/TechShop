// KAN-56 (TS_118) + KAN-57 (TS_119): chân trang chỉ hiện liên kết https://. Chạy: node --test frontend/tests/socialLinks.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { safeSocialUrl, socialUrlError } from '../src/utils/socialLinks.js';

test('bỏ liên kết hỏng / nguy hiểm khi hiển thị', () => {
  for (const v of ['fb.com/NEW', 'zalo.me/old', "javascript:void(document.title='XSS-TS')", ' javascript:alert(1)', 'http://facebook.com/x', null, undefined]) {
    assert.equal(safeSocialUrl(v), '', String(v));
  }
  assert.equal(safeSocialUrl('https://facebook.com/techshop'), 'https://facebook.com/techshop');
});

test('báo lỗi ngay ở ô nhập của trang quản trị', () => {
  assert.match(socialUrlError('fb.com/NEW', 'Facebook'), /bắt đầu bằng https:\/\//);
  assert.equal(socialUrlError('', 'Facebook'), null);
  assert.equal(socialUrlError('https://zalo.me/0901234567', 'Zalo'), null);
});
