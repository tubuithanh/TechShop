// KAN-48 (TS_093): kiểm tra giới hạn + hỏi lại khi mức giảm lớn ở trang quản trị. Chạy: node --test frontend/tests/voucherLimits.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { voucherLimitError, bigDiscountWarning } from '../src/utils/voucherLimits.js';

test('chặn mức giảm vượt giới hạn', () => {
  assert.equal(voucherLimitError({ discountType: 'fixed', discountValue: 1e12 }), 'Mức giảm tối đa 50.000.000đ');
  assert.match(voucherLimitError({ discountType: 'percent', discountValue: 10, maxDiscountAmount: '0' }), /từ 1\.000đ đến 50\.000\.000đ/);
  assert.equal(voucherLimitError({ discountType: 'percent', discountValue: 10, maxDiscountAmount: '' }), null);
  assert.equal(voucherLimitError({ discountType: 'fixed', discountValue: 200000 }), null);
});

test('hỏi lại khi mức giảm lớn', () => {
  assert.equal(bigDiscountWarning({ discountType: 'fixed', discountValue: 5000000 }), 'Mã này giảm 5.000.000đ cho mỗi đơn hàng.');
  assert.match(bigDiscountWarning({ discountType: 'percent', discountValue: 60, maxDiscountAmount: '' }), /không giới hạn/);
  assert.equal(bigDiscountWarning({ discountType: 'fixed', discountValue: 200000 }), null);
  assert.equal(bigDiscountWarning({ discountType: 'percent', discountValue: 10, maxDiscountAmount: '500000' }), null);
});
