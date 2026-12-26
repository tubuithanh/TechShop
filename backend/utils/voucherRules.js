// utils/voucherRules.js - các điều kiện bổ sung của mã giảm giá (SỬA LỖI KAN-40 / KAN-41 / KAN-42)
//  - discountType 'shipping': mã GIẢM PHÍ VẬN CHUYỂN, giảm tối đa bằng phí ship của đơn (trước đây FREESHIP lưu là
//    mã giảm cố định nên trừ 30.000đ vào tiền hàng kể cả khi đơn không có phí ship)
//  - weekdays: chỉ dùng được vào các ngày trong tuần đã chọn (0 = Chủ nhật ... 6 = Thứ 7), trống = mọi ngày
//  - firstOrderOnly: chỉ áp dụng cho đơn hàng đầu tiên (khách chưa có đơn nào, không tính đơn đã hủy / trả hàng)
const Order = require('../models/Order');

const DAY_NAMES = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
const VN_OFFSET_MS = 7 * 3600 * 1000; // giờ Việt Nam = UTC+7 (không có giờ mùa hè)

const SHIPPING_ZERO_ERROR = 'Đơn hàng không có phí vận chuyển nên không áp dụng được mã giảm phí vận chuyển';
const FIRST_ORDER_ERROR = 'Mã chỉ áp dụng cho đơn hàng đầu tiên của khách hàng mới';

// Thứ trong tuần theo giờ Việt Nam (server có thể chạy giờ UTC)
const vnWeekday = (date = new Date()) => new Date(date.getTime() + VN_OFFSET_MS).getUTCDay();

// "Thứ 7, Chủ nhật" - Thứ 2 trước, Chủ nhật cuối
const weekdayLabel = (days) => [...new Set(days)].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => DAY_NAMES[d]).join(', ');

// Chuẩn hóa danh sách ngày gửi lên từ form admin: số nguyên 0..6, không trùng. Trả về { data } hoặc { error }
function parseWeekdays(value) {
  if (value === undefined || value === null || value === '') return { data: [] };
  if (!Array.isArray(value)) return { error: 'Ngày áp dụng trong tuần không hợp lệ' };
  const days = value.map(Number);
  if (days.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) return { error: 'Ngày áp dụng trong tuần không hợp lệ' };
  const unique = [...new Set(days)].sort((a, b) => a - b);
  return { data: unique.length === 7 ? [] : unique }; // chọn đủ 7 ngày = mọi ngày
}

// Lỗi khi hôm nay không thuộc ngày áp dụng của mã (null = dùng được)
function weekdayError(voucher, now = new Date()) {
  const days = voucher.weekdays || [];
  if (!days.length || days.includes(vnWeekday(now))) return null;
  return `Mã ${voucher.code} chỉ áp dụng vào ${weekdayLabel(days)}`;
}

// Lỗi khi mã chỉ dành cho đơn đầu tiên mà khách đã có đơn (null = dùng được)
async function firstOrderError(voucher, userId, session = null) {
  if (!voucher.firstOrderOnly) return null;
  if (!userId) return FIRST_ORDER_ERROR; // khách lẻ tại quầy không xác định được "đơn đầu tiên"
  const previous = await Order.countDocuments({ userId, status: { $nin: ['cancelled', 'returned'] } }, session ? { session } : undefined);
  return previous > 0 ? FIRST_ORDER_ERROR : null;
}

// Kiểm tra cả hai điều kiện trên
async function extraRulesError(voucher, userId, { now = new Date(), session = null } = {}) {
  return weekdayError(voucher, now) || (await firstOrderError(voucher, userId, session));
}

// Số tiền mã giảm phí vận chuyển: không vượt quá phí ship
const shippingDiscount = (voucher, shippingFee) => Math.max(0, Math.round(Math.min(voucher.discountValue, shippingFee || 0)));

module.exports = {
  DAY_NAMES, SHIPPING_ZERO_ERROR, FIRST_ORDER_ERROR,
  vnWeekday, weekdayLabel, parseWeekdays, weekdayError, firstOrderError, extraRulesError, shippingDiscount
};
