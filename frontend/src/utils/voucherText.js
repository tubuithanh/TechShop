// utils/voucherText.js - mô tả mã giảm giá dùng chung (KAN-40 / KAN-41 / KAN-42)
// discountType: percent (giảm %) | fixed (giảm số tiền) | shipping (giảm phí vận chuyển, tối đa bằng phí ship)
const vnd = (v) => `${(v || 0).toLocaleString('vi-VN')}đ`;

export const DAY_NAMES = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Thứ 2 ... Chủ nhật

// "Giảm 10% tối đa 500.000đ" | "Giảm 100.000đ" | "Giảm 30.000đ phí vận chuyển"
export const discountText = (v) => {
  if (v.discountType === 'percent') return `Giảm ${v.discountValue}%${v.maxDiscountAmount ? ` tối đa ${vnd(v.maxDiscountAmount)}` : ''}`;
  if (v.discountType === 'shipping') return `Giảm ${vnd(v.discountValue)} phí vận chuyển`;
  return `Giảm ${vnd(v.discountValue)}`;
};

export const weekdayText = (days) => (days?.length ? WEEK_ORDER.filter((d) => days.includes(d)).map((d) => DAY_NAMES[d]).join(', ') : '');

// Điều kiện thêm để hiện cho khách: ngày áp dụng, đơn đầu tiên
export const ruleTexts = (v) => [
  v.weekdays?.length ? `Chỉ áp dụng vào ${weekdayText(v.weekdays)}` : '',
  v.firstOrderOnly ? 'Chỉ áp dụng cho đơn hàng đầu tiên' : ''
].filter(Boolean);
