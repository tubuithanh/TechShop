// Kiểm thử thông báo kiểm tra email tiếng Việt (KAN-39 / TS_084). Chạy: node --test frontend/tests/customerValidation.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { validateEmail } from '../src/utils/customerValidation.js';

test('TS_084: bỏ trống email -> "Vui lòng nhập email"', () => {
  assert.equal(validateEmail(''), 'Vui lòng nhập email');
  assert.equal(validateEmail('   '), 'Vui lòng nhập email');
  assert.equal(validateEmail(undefined), 'Vui lòng nhập email');
});

test('TS_084: email sai dạng -> thông báo tiếng Việt', () => {
  for (const bad of ['abc@', 'abc', '@example.com', 'abc@example', 'a b@example.com']) {
    assert.equal(validateEmail(bad), 'Email không hợp lệ, vui lòng nhập đúng dạng ten@example.com', bad);
  }
});

test('Email hợp lệ -> không có lỗi', () => {
  assert.equal(validateEmail('customer@example.com'), null);
  assert.equal(validateEmail('  ten.ho+1@techshop.vn  '), null);
});
