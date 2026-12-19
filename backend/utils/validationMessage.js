// =====================================================================================================
// utils/validationMessage.js - đổi lỗi kiểm tra dữ liệu của Mongoose (ValidationError / CastError) thành
// thông báo tiếng Việt dễ hiểu (NFR12), không lộ tên trường nội bộ.
// KAN-31 / TS_056: trước đây thêm sản phẩm thiếu tên trả "Product validation failed: title: Path `title` is required."
// =====================================================================================================

// Tên hiển thị của các trường hay gặp (theo phần cuối của đường dẫn, VD "variants.0.price" -> "price")
const FIELD_LABELS = {
  title: 'tên sản phẩm',
  name: 'tên',
  slug: 'đường dẫn (slug)',
  price: 'giá bán',
  salePrice: 'giá khuyến mãi',
  color: 'màu sắc',
  storage: 'dung lượng',
  vatRate: 'thuế VAT (%)',
  warrantyMonths: 'số tháng bảo hành',
  warrantyStartFrom: 'thời điểm tính bảo hành',
  warrantyProvider: 'đơn vị bảo hành',
  categoryId: 'danh mục',
  brandId: 'thương hiệu',
  email: 'email',
  phoneNumber: 'số điện thoại',
  quantity: 'số lượng',
  stock: 'số lượng tồn kho'
};

const capitalize = s => s.charAt(0).toUpperCase() + s.slice(1);

// "variants.0.price" -> { label: 'giá bán', prefix: 'Phiên bản 1: ' }
function describePath(path = '') {
  const parts = String(path).split('.');
  const field = parts[parts.length - 1];
  const label = FIELD_LABELS[field] || 'dữ liệu';
  const variantIdx = parts[0] === 'variants' && /^\d+$/.test(parts[1] || '') ? Number(parts[1]) + 1 : null;
  return { label, prefix: variantIdx ? `Phiên bản ${variantIdx}: ` : '' };
}

// Một lỗi của 1 trường -> 1 câu tiếng Việt
// key = khóa trong err.errors (đường dẫn đầy đủ, VD "variants.0.price"; e.path của lỗi lồng chỉ là "price")
function fieldMessage(e, key) {
  const { label, prefix } = describePath(key || e.path);
  const props = e.properties || {};
  let msg;
  if (e.name === 'CastError') msg = `${capitalize(label)} không đúng định dạng`;
  else if (e.kind === 'required') msg = `Vui lòng nhập ${label}`;
  else if (e.kind === 'min') msg = `${capitalize(label)} phải lớn hơn hoặc bằng ${props.min}`;
  else if (e.kind === 'max') msg = `${capitalize(label)} phải nhỏ hơn hoặc bằng ${props.max}`;
  else if (e.kind === 'minlength') msg = `${capitalize(label)} phải có ít nhất ${props.minlength} ký tự`;
  else if (e.kind === 'maxlength') msg = `${capitalize(label)} không được quá ${props.maxlength} ký tự`;
  else if (e.kind === 'enum') msg = `${capitalize(label)} không hợp lệ`;
  else if (e.kind === 'user defined' && props.message && !/Path `/.test(props.message)) msg = props.message; // thông báo tự viết trong schema
  else msg = `${capitalize(label)} không hợp lệ`;
  return prefix + msg;
}

// Trả về thông báo tiếng Việt cho lỗi Mongoose, hoặc null nếu không phải lỗi kiểm tra dữ liệu
function translateMongooseError(err) {
  if (!err) return null;
  if (err.name === 'ValidationError' && err.errors) {
    const msgs = [...new Set(Object.entries(err.errors).map(([key, e]) => fieldMessage(e, key)))];
    return msgs.length ? msgs.join('; ') : 'Dữ liệu không hợp lệ';
  }
  if (err.name === 'CastError') return fieldMessage(err); // VD: id sai định dạng ObjectId
  return null;
}

module.exports = { translateMongooseError };
