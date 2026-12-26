const { makeSlug } = require('../utils/slug');
const Category = require('../models/Category');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const { normalizeName, nameError, findSimilarName } = require('../utils/nameRules'); // KAN-50

const getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ name: 1 });
  res.json({ data: categories });
});

// Dùng chung 1 hàm tạo slug cho cả tạo mới và cập nhật - trước đây updateCategory thiếu tuỳ chọn
// "remove" so với createCategory, khiến đổi tên 1 danh mục có thể ra slug khác dạng (giữ dấu câu)
// so với tạo mới danh mục cùng tên đó.
function buildCategorySlug(name) {
  return makeSlug(name);
}

// SỬA LỖI (KAN-50 / TS_095): tên rỗng trước đây đi thẳng xuống Mongoose -> lỗi kỹ thuật
// "Category validation failed: name: Path `name` is required., slug: ..."; nay kiểm tra tên ở controller (2-100 ký tự)
async function categoryNameProblem(name, excludeId) {
  const err = nameError(name, 'danh mục');
  if (err) return { status: 400, message: err };
  const similar = await findSimilarName(Category, name, excludeId);
  if (similar) return { status: 409, message: `Tên danh mục đã tồn tại (trùng với "${similar.name}")` };
  return null;
}

const createCategory = asyncHandler(async (req, res) => {
  const { image } = req.body;
  const problem = await categoryNameProblem(req.body.name);
  if (problem) return res.status(problem.status).json({ message: problem.message });
  const name = normalizeName(req.body.name);
  const slug = buildCategorySlug(name);
  try {
    const category = await Category.create({ name, image, slug });
    res.status(201).json({ data: category });
  } catch (err) {
    // slug là unique - 2 tên khác nhau có thể trùng slug sau khi chuẩn hoá (VD: bỏ dấu câu)
    if (err.code === 11000) return res.status(409).json({ message: 'Tên danh mục đã tồn tại' });
    throw err;
  }
});

const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) return res.status(404).json({ message: 'Không tìm thấy danh mục' });
  // Không cho sửa specTemplate qua API: mẫu thông số (kể cả cờ "numeric") được quản lý trong code
  // (utils/specTemplates.js) và backend tách số/lọc theo đúng bản trong code. Nếu cho sửa ở database,
  // 2 bên lệch nhau: giao diện hiện ô lọc cho trường mà backend không lọc được (bộ lọc âm thầm vô hiệu).
  const { specTemplate, ...updates } = req.body;
  if (req.body.name !== undefined) {
    const problem = await categoryNameProblem(req.body.name, category._id);
    if (problem) return res.status(problem.status).json({ message: problem.message });
    updates.name = normalizeName(req.body.name);
  }
  Object.assign(category, updates);
  if (req.body.name !== undefined) category.slug = buildCategorySlug(updates.name);
  try {
    await category.save();
    res.json({ data: category });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'Tên danh mục đã tồn tại' });
    throw err;
  }
});

const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) return res.status(404).json({ message: 'Không tìm thấy danh mục' });
  // Xoá cứng danh mục còn sản phẩm tham chiếu sẽ để lại categoryId "treo" (trỏ tới danh mục không
  // còn tồn tại) trên các sản phẩm đó - chặn xoá thay vì cho phép tạo dữ liệu mồ côi.
  const productCount = await Product.countDocuments({ categoryId: category._id, isActive: true });
  if (productCount > 0) {
    return res.status(400).json({ message: `Không thể xóa - còn ${productCount} sản phẩm thuộc danh mục này` });
  }
  await category.deleteOne();
  res.json({ message: 'Đã xóa danh mục' });
});

module.exports = { getCategories, createCategory, updateCategory, deleteCategory };
