const Brand = require('../models/Brand');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const { normalizeName, nameError, findSimilarName } = require('../utils/nameRules'); // KAN-49

const getBrands = asyncHandler(async (req, res) => {
  const brands = await Brand.find().sort({ name: 1 });
  res.json({ data: brands });
});

// SỬA LỖI (KAN-49 / TS_094): trước đây chỉ so trùng không phân biệt hoa thường, không kiểm tra rỗng / độ dài nên
// tạo được nhãn hàng " ", tên 300 ký tự, "ASUS!" / "A.S.U.S" / "Asus-" khi đã có "ASUS".
// Nay: tên 2-100 ký tự, so trùng sau khi bỏ dấu, dấu câu, khoảng trắng (dùng chung với danh mục - utils/nameRules.js)
async function brandNameProblem(name, excludeId) {
  const err = nameError(name, 'nhãn hàng');
  if (err) return { status: 400, message: err };
  const similar = await findSimilarName(Brand, name, excludeId);
  if (similar) return { status: 409, message: `Tên nhãn hàng đã tồn tại (trùng với "${similar.name}")` };
  return null;
}

const createBrand = asyncHandler(async (req, res) => {
  const problem = await brandNameProblem(req.body.name);
  if (problem) return res.status(problem.status).json({ message: problem.message });
  const brand = await Brand.create({ ...req.body, name: normalizeName(req.body.name) });
  res.status(201).json({ data: brand });
});

const updateBrand = asyncHandler(async (req, res) => {
  const brand = await Brand.findById(req.params.id);
  if (!brand) return res.status(404).json({ message: 'Không tìm thấy nhãn hàng' });
  if (req.body.name !== undefined) {
    const problem = await brandNameProblem(req.body.name, brand._id);
    if (problem) return res.status(problem.status).json({ message: problem.message });
  }
  Object.assign(brand, req.body);
  if (req.body.name !== undefined) brand.name = normalizeName(req.body.name);
  await brand.save();
  res.json({ data: brand });
});

const deleteBrand = asyncHandler(async (req, res) => {
  const brand = await Brand.findById(req.params.id);
  if (!brand) return res.status(404).json({ message: 'Không tìm thấy nhãn hàng' });
  // Xoá cứng nhãn hàng còn sản phẩm tham chiếu sẽ để lại brandId "treo" trên các sản phẩm đó -
  // chặn xoá thay vì cho phép tạo dữ liệu mồ côi.
  const productCount = await Product.countDocuments({ brandId: brand._id, isActive: true });
  if (productCount > 0) {
    return res.status(400).json({ message: `Không thể xóa - còn ${productCount} sản phẩm thuộc nhãn hàng này` });
  }
  await brand.deleteOne();
  res.json({ message: 'Đã xóa nhãn hàng' });
});

module.exports = { getBrands, createBrand, updateBrand, deleteBrand };
