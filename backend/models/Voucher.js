const mongoose = require('mongoose');
const { searchablePlugin } = require('../utils/search');

const voucherSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true },
    description: String,
    // percent = giảm % tiền hàng | fixed = giảm số tiền cố định | shipping = giảm phí vận chuyển (tối đa bằng phí ship, KAN-40)
    discountType: { type: String, enum: ['percent', 'fixed', 'shipping'], required: true },
    discountValue: { type: Number, required: true },
    maxDiscountAmount: Number, // áp dụng khi discountType = percent
    minOrderValue: { type: Number, default: 0 },
    usageLimit: { type: Number, default: 0 }, // 0 = không giới hạn (tổng toàn hệ thống)
    usedCount: { type: Number, default: 0 },
    perCustomerLimit: { type: Number, default: 1 }, // 0 = không giới hạn số lần dùng của mỗi khách
    // Phạm vi áp dụng (trống = không giới hạn). Mã chỉ giảm trên phần tiền của các sản phẩm khớp
    // danh mục/sản phẩm; chỉ dùng được ở các chi nhánh / cho các hạng thành viên đã chọn.
    categoryIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
    productIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    storeIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Store' }],
    tierKeys: [{ type: String }],
    weekdays: [{ type: Number, min: 0, max: 6 }], // ngày áp dụng trong tuần theo giờ VN (0 = Chủ nhật ... 6 = Thứ 7); trống = mọi ngày (KAN-41)
    firstOrderOnly: { type: Boolean, default: false }, // chỉ áp dụng cho đơn hàng đầu tiên của khách (KAN-42)
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date, required: true },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

voucherSchema.methods.isValidNow = function () {
  const now = new Date();
  return (
    this.isActive &&
    now >= this.startDate &&
    now <= this.endDate &&
    (this.usageLimit === 0 || this.usedCount < this.usageLimit)
  );
};

// Tìm kiếm không dấu: mã và mô tả chương trình
voucherSchema.plugin(searchablePlugin, { getParts: (doc) => [doc.code, doc.description] });

module.exports = mongoose.model('Voucher', voucherSchema);
