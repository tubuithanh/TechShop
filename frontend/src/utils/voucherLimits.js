// utils/voucherLimits.js - giới hạn mức giảm của mã giảm giá (SỬA LỖI KAN-48 / TS_093), khớp backend voucherController
export const MAX_VOUCHER_AMOUNT = 50000000; // mã giảm số tiền / phí ship và "giảm tối đa" của mã %: tối đa 50 triệu đồng
export const MIN_MAX_DISCOUNT = 1000; // "giảm tối đa" 0đ làm mã vô dụng -> nếu nhập phải từ 1.000đ
export const BIG_AMOUNT = 5000000; // từ 5 triệu đồng trở lên: hỏi lại trước khi lưu
export const BIG_PERCENT = 50; // giảm từ 50% trở lên mà không đặt "giảm tối đa": hỏi lại

const vnd = (n) => `${Number(n).toLocaleString('vi-VN')}đ`;

// Lỗi chặn lưu (null = hợp lệ)
export function voucherLimitError({ discountType, discountValue, maxDiscountAmount }) {
  const value = Number(discountValue);
  if (discountType !== 'percent' && value > MAX_VOUCHER_AMOUNT) return `Mức giảm tối đa ${vnd(MAX_VOUCHER_AMOUNT)}`;
  if (discountType === 'percent' && maxDiscountAmount !== '' && maxDiscountAmount !== null && maxDiscountAmount !== undefined) {
    const max = Number(maxDiscountAmount);
    if (!Number.isInteger(max) || max < MIN_MAX_DISCOUNT || max > MAX_VOUCHER_AMOUNT) {
      return `Giảm tối đa phải từ ${vnd(MIN_MAX_DISCOUNT)} đến ${vnd(MAX_VOUCHER_AMOUNT)} (để trống nếu không giới hạn)`;
    }
  }
  return null;
}

// Cảnh báo cần xác nhận (null = không cần hỏi)
export function bigDiscountWarning({ discountType, discountValue, maxDiscountAmount }) {
  const value = Number(discountValue);
  if (discountType !== 'percent' && value >= BIG_AMOUNT) return `Mã này giảm ${vnd(value)} cho mỗi đơn hàng.`;
  const noCap = maxDiscountAmount === '' || maxDiscountAmount === null || maxDiscountAmount === undefined;
  if (discountType === 'percent' && value >= BIG_PERCENT && noCap) return `Mã này giảm ${value}% và không giới hạn số tiền giảm tối đa.`;
  if (discountType === 'percent' && !noCap && Number(maxDiscountAmount) >= BIG_AMOUNT) return `Mã này giảm tối đa ${vnd(maxDiscountAmount)} cho mỗi đơn hàng.`;
  return null;
}
