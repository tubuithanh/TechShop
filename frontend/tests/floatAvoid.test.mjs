// KAN-53 (TS_098) + KAN-54 (TS_099): nút chat / thanh so sánh không che nút mua hàng, đặt hàng. Chạy: node --test frontend/tests/floatAvoid.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rectsOverlap } from '../src/hooks/useFloatAvoid.js';

const box = (left, top, right, bottom) => ({ left, top, right, bottom, width: right - left, height: bottom - top });
const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

test('phát hiện đè: đúng tọa độ trong mô tả lỗi', () => {
  // nút "Thêm vào giỏ" [236,560-340,644], nút chat [280,540-336,596] (KAN-53)
  assert.equal(rectsOverlap(box(280, 540, 336, 596), box(236, 560, 340, 644)), true);
  assert.equal(rectsOverlap(box(305, 650, 361, 706), box(12, 560, 363, 602)), false); // tách xa nhau
  assert.equal(rectsOverlap(box(0, 0, 0, 0), box(0, 0, 10, 10)), false); // phần tử ẩn
});

test('các nút quan trọng được đánh dấu, phần tử nổi dùng chung cơ chế nhường chỗ', () => {
  assert.match(read('pages/ProductDetailPage.jsx'), /data-float-avoid/);
  assert.match(read('pages/CheckoutPage.jsx'), /data-float-avoid/);
  assert.match(read('pages/CartPage.jsx'), /data-float-avoid/);
  assert.match(read('components/ChatWidget.jsx'), /useFloatAvoid\(fabRef/);
  const bar = read('components/CompareBar.jsx');
  assert.match(bar, /useFloatAvoid\(barRef/);
  assert.match(bar, /pathname === '\/cart' \|\| pathname\.startsWith\('\/checkout'\)/); // ẩn hẳn ở giỏ hàng / thanh toán
});
