// hooks/useFloatAvoid.js - tạm ẩn phần tử nổi (nút chat, thanh so sánh) khi nó đè lên nút quan trọng
// SỬA LỖI (KAN-53 / TS_098, KAN-54 / TS_099): trên điện thoại, nút chat nổi che nút "Thêm vào giỏ" ở trang sản phẩm,
// nút chat + thanh "So sánh ngay" che nút "Đặt hàng" ở trang thanh toán. Nút nào không được che thì gắn
// thuộc tính data-float-avoid; phần tử nổi dùng hook này sẽ mờ đi + không nhận bấm khi đang đè lên nút đó.
import { useEffect, useState } from 'react';

const GAP = 6; // khoảng hở tối thiểu (px) giữa phần tử nổi và nút

// Hai hình chữ nhật (DOMRect) có chạm nhau không - xuất riêng để kiểm thử
export function rectsOverlap(a, b, gap = GAP) {
  if (!a || !b || !a.width || !a.height || !b.width || !b.height) return false;
  return a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap;
}

export default function useFloatAvoid(ref, { enabled = true } = {}) {
  const [overlap, setOverlap] = useState(false);
  useEffect(() => {
    if (!enabled) { setOverlap(false); return undefined; }
    let frame = 0;
    const check = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const mine = el.getBoundingClientRect();
      const hit = [...document.querySelectorAll('[data-float-avoid]')].some((target) => rectsOverlap(mine, target.getBoundingClientRect()));
      setOverlap(hit);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(check); };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const timer = setInterval(schedule, 600); // bố cục đổi khi tải dữ liệu / đổi trang
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      clearInterval(timer);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ref, enabled]);
  return overlap;
}

// style cho phần tử nổi đang phải nhường chỗ
export const yieldStyle = (overlap) => (overlap ? { opacity: 0, pointerEvents: 'none', transition: 'opacity .15s' } : { transition: 'opacity .15s' });
