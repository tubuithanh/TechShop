// utils/nameRules.js - kiểm tra tên nhãn hàng / danh mục (SỬA LỖI KAN-49 / TS_094, KAN-50 / TS_095)
// Trước đây thêm nhãn hàng tên " ", tên 300 ký tự, "ASUS!" / "A.S.U.S" (đã có "ASUS") đều được; thêm danh mục tên rỗng
// trả thông báo kỹ thuật. Dùng chung cho cả 2 chức năng.
const { makeSlug } = require('./slug');

const NAME_MIN = 2;
const NAME_MAX = 100;

// Bỏ khoảng trắng thừa: "  Điện   thoại " -> "Điện thoại"
const normalizeName = (name) => (typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : '');

// Khóa so trùng: bỏ dấu, dấu câu, khoảng trắng, hoa thường -> "ASUS!", "A.S.U.S", "Asus-" đều là "asus"
const nameKey = (name) => makeSlug(normalizeName(name)).replace(/-/g, '');

// Trả thông báo lỗi tiếng Việt hoặc null. label: "nhãn hàng", "danh mục"
function nameError(name, label) {
  const value = normalizeName(name);
  if (!value) return `Vui lòng nhập tên ${label}`;
  if (value.length < NAME_MIN || value.length > NAME_MAX) return `Tên ${label} phải từ ${NAME_MIN} đến ${NAME_MAX} ký tự`;
  if (!nameKey(value)) return `Tên ${label} phải có chữ hoặc số`;
  return null;
}

// Tìm bản ghi khác có tên "gần trùng" (cùng khóa so trùng)
async function findSimilarName(Model, name, excludeId) {
  const key = nameKey(name);
  const others = await Model.find(excludeId ? { _id: { $ne: excludeId } } : {}).select('name').lean();
  return others.find((o) => nameKey(o.name) === key) || null;
}

module.exports = { NAME_MIN, NAME_MAX, normalizeName, nameKey, nameError, findSimilarName };
