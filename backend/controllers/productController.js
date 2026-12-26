const mongoose = require('mongoose');
const { makeSlug } = require('../utils/slug');
const Product = require('../models/Product');
const StoreInventory = require('../models/StoreInventory');
const Order = require('../models/Order');
const Warranty = require('../models/Warranty');
const Review = require('../models/Review');
const Question = require('../models/Question');
const Cart = require('../models/Cart');
const User = require('../models/User');
const ProductCollection = require('../models/ProductCollection');
const Post = require('../models/Post');
const { withTransaction, BusinessError } = require('../utils/transaction');
const asyncHandler = require('../utils/asyncHandler');
const { searchFilter } = require('../utils/search');
const { compareKind } = require('../utils/productKind'); // KAN-59: loại phụ kiện khi so sánh
const { NUMERIC_KEYS } = require('../utils/specNumbers');

// @route GET /api/products/filter-ranges?categoryId=&brandId=&keyword=
// Khoảng giá trị THỰC TẾ (thấp nhất - cao nhất) của giá bán và các thông số dạng số - làm giới hạn cho thanh kéo
// lọc ở trang danh sách sản phẩm. keys: danh sách thông số cần tính (chỉ nhận khóa trong NUMERIC_KEYS).
// @route GET /api/products/home-stats - số liệu thật cho các ô thống kê ở trang chủ (SỬA LỖI KAN-47 / TS_092)
// Trước đây trang chủ ghi cố định "1.000+ sản phẩm" và "4.6/5" trong khi thực tế 263 sản phẩm, trung bình 3,8/5.
// productCount: sản phẩm đang bán (cùng điều kiện với danh sách sản phẩm); ratingAverage: trung bình mọi đánh giá
// của các sản phẩm đó (cùng cách tính với phần đánh giá ở trang chi tiết).
const getHomeStats = asyncHandler(async (req, res) => {
  const activeIds = await Product.distinct('_id', { isActive: true });
  const [row] = await Review.aggregate([
    { $match: { productId: { $in: activeIds } } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } }
  ]);
  res.json({ data: { productCount: activeIds.length, ratingAverage: row ? Math.round(row.avg * 10) / 10 : 0, ratingCount: row?.count || 0 } });
});

// @route GET /api/products/admin/config-price-check - cảnh báo giá ngược cấu hình cho trang quản trị (SỬA LỖI KAN-45 / TS_090)
// Cùng dòng máy mà bản cấu hình cao (RAM / SSD / kích thước lớn hơn) lại rẻ hơn bản cấu hình thấp -> liệt kê để admin sửa.
const getConfigPriceCheck = asyncHandler(async (req, res) => {
  const { findConfigPriceInversions } = require('../utils/configPricing');
  const products = await Product.find({ isActive: true }).select('title categoryId brandId price salePrice effectivePrice').lean();
  const pairs = findConfigPriceInversions(products);
  res.json({ data: { count: pairs.length, pairs: pairs.slice(0, 200) } });
});

const getFilterRanges = asyncHandler(async (req, res) => {
  const { categoryId, brandId, keyword } = req.query;
  const match = { isActive: true, ...(searchFilter(keyword) || {}) };
  if (typeof categoryId === 'string' && mongoose.isValidObjectId(categoryId)) match.categoryId = new mongoose.Types.ObjectId(categoryId);
  if (typeof brandId === 'string' && brandId) {
    const ids = brandId.split(',').filter((id) => mongoose.isValidObjectId(id)).map((id) => new mongoose.Types.ObjectId(id));
    if (ids.length) match.brandId = { $in: ids };
  }
  const keys = String(req.query.keys || '')
    .split(',')
    .map((k) => k.trim())
    .filter((k) => NUMERIC_KEYS.has(k))
    .slice(0, 20);
  // Tên thông số có dấu cách/tiếng Việt -> đặt bí danh s0, s1... cho kết quả gộp, đọc giá trị bằng $getField
  const group = { _id: null, priceMin: { $min: '$effectivePrice' }, priceMax: { $max: '$effectivePrice' }, count: { $sum: 1 } };
  keys.forEach((k, i) => {
    const value = { $getField: { field: k, input: '$specNumbers' } };
    group[`s${i}min`] = { $min: value };
    group[`s${i}max`] = { $max: value };
  });
  const [r] = await Product.aggregate([{ $match: match }, { $group: group }]);
  const specs = {};
  keys.forEach((k, i) => {
    if (r && r[`s${i}min`] != null && r[`s${i}max`] != null) specs[k] = { min: r[`s${i}min`], max: r[`s${i}max`] };
  });
  res.json({
    data: {
      count: r?.count || 0,
      price: r && r.priceMin != null ? { min: r.priceMin, max: r.priceMax } : null,
      specs
    }
  });
});

// @route GET /api/products
// (params `page` + `limit`: phân trang kiểu số trang, dùng cho trang quản trị;
//  param `cursor` + `limit`: phân trang kiểu cursor, dùng cho trang danh sách sản phẩm phía khách hàng.
//  param `includeInactive=true`: cho phép trang quản trị thấy cả sản phẩm đã ẩn (isActive=false))
const getProducts = asyncHandler(async (req, res) => {
  const {
    keyword,
    categoryId,
    brandId,
    minPrice,
    maxPrice,
    specFilters,
    sort = 'newest',
    cursor,
    page,
    limit = 12,
    includeInactive,
    isActive,
    storeId
  } = req.query;

  const filter = includeInactive === 'true' ? {} : { isActive: true };
  // Admin lọc theo trạng thái bán (chỉ có tác dụng khi includeInactive=true)
  if (includeInactive === 'true' && (isActive === 'true' || isActive === 'false')) filter.isActive = isActive === 'true';
  // Tìm không dấu theo tên, thương hiệu, màu/dung lượng (thay cho $text - vốn phải gõ đúng dấu và đủ từ)
  Object.assign(filter, searchFilter(keyword));
  if (categoryId) filter.categoryId = categoryId;
  if (brandId) filter.brandId = { $in: brandId.split(',') };
  // Xem sản phẩm của 1 cửa hàng: chỉ những sản phẩm còn hàng (ít nhất 1 phiên bản) ở cửa hàng đó
  if (storeId) {
    if (!mongoose.isValidObjectId(storeId)) return res.status(400).json({ message: 'Cửa hàng không hợp lệ' });
    filter._id = { $in: await StoreInventory.distinct('productId', { storeId, stock: { $gt: 0 } }) };
  }
  // Lọc/sắp xếp theo effectivePrice (giá THẬT khách trả = salePrice||price), không phải "price"
  // (giá gốc trước khuyến mãi) - nếu không, sản phẩm đang giảm giá sâu có thể bị loại khỏi kết quả
  // lọc theo ngân sách của khách dù giá thực tế vẫn nằm trong khoảng đó.
  // Chỉ nhận số hữu hạn (giá trị lạ như "abc" bị bỏ qua thay vì làm truy vấn lỗi)
  const priceRange = {};
  if (minPrice !== undefined && minPrice !== '' && Number.isFinite(Number(minPrice))) priceRange.$gte = Number(minPrice);
  if (maxPrice !== undefined && maxPrice !== '' && Number.isFinite(Number(maxPrice))) priceRange.$lte = Number(maxPrice);
  if (Object.keys(priceRange).length) filter.effectivePrice = priceRange;

  // Lọc theo thông số dạng số: specFilters=[{"key":"RAM","min":8},{"key":"Pin","min":5000}]. Chỉ
  // chấp nhận khóa nằm trong NUMERIC_KEYS và min/max là số hữu hạn - khóa được ghép vào đường dẫn
  // truy vấn Mongo (specNumbers.<key>) nên KHÔNG được để client truyền khóa tùy ý.
  if (specFilters) {
    let parsed;
    try {
      parsed = JSON.parse(specFilters);
    } catch {
      return res.status(400).json({ message: 'Bộ lọc thông số không hợp lệ' });
    }
    if (!Array.isArray(parsed)) return res.status(400).json({ message: 'Bộ lọc thông số không hợp lệ' });
    for (const f of parsed) {
      if (!f || !NUMERIC_KEYS.has(f.key)) continue;
      const range = {};
      if (f.min !== undefined && f.min !== '' && Number.isFinite(Number(f.min))) range.$gte = Number(f.min);
      if (f.max !== undefined && f.max !== '' && Number.isFinite(Number(f.max))) range.$lte = Number(f.max);
      if (Object.keys(range).length) filter[`specNumbers.${f.key}`] = range;
    }
  }

  // Trường sắp xếp chính của từng chế độ sort, kèm _id làm tiêu chí phụ để đảm bảo
  // thứ tự ổn định (nhiều sản phẩm có thể trùng price/soldCount/ratingAverage)
  const sortFieldMap = {
    newest: null, // chỉ sort theo _id
    price_asc: { field: 'effectivePrice', dir: 1 },
    price_desc: { field: 'effectivePrice', dir: -1 },
    best_selling: { field: 'soldCount', dir: -1 },
    top_rated: { field: 'ratingAverage', dir: -1 }
  };
  const sortConfig = sortFieldMap[sort] !== undefined ? sortFieldMap[sort] : sortFieldMap.newest;
  const sortMap = sortConfig
    ? { [sortConfig.field]: sortConfig.dir, _id: -1 }
    : { _id: -1 };

  // Đếm tổng số sản phẩm khớp bộ lọc THỰC (chưa cộng thêm điều kiện cursor) để trả về
  // total/totalPages cho giao diện phân trang kiểu số trang (trang quản trị).
  const total = await Product.countDocuments(filter);

  if (!page && cursor) {
    try {
      const { v, id } = JSON.parse(Buffer.from(cursor, 'base64').toString('utf8'));
      if (sortConfig) {
        const cmpOp = sortConfig.dir === 1 ? '$gt' : '$lt';
        filter.$or = [
          { [sortConfig.field]: { [cmpOp]: v } },
          { [sortConfig.field]: v, _id: { $lt: id } }
        ];
      } else {
        filter._id = { $lt: id };
      }
    } catch {
      // cursor không hợp lệ, bỏ qua và trả về từ đầu danh sách
    }
  }

  let query = Product.find(filter)
    .populate('categoryId', 'name slug')
    .populate('brandId', 'name image')
    .sort(sortMap)
    .limit(Number(limit));
  if (page) query = query.skip((Number(page) - 1) * Number(limit));

  const products = await query;

  const last = products[products.length - 1];
  const nextCursor =
    !page && products.length === Number(limit) && last
      ? Buffer.from(JSON.stringify({ v: sortConfig ? last[sortConfig.field] : undefined, id: last._id })).toString('base64')
      : null;
  res.json({
    data: products,
    nextCursor,
    total,
    page: page ? Number(page) : undefined,
    totalPages: page ? Math.ceil(total / Number(limit)) : undefined
  });
});

// @route GET /api/products/:slug
const getProductBySlug = asyncHandler(async (req, res) => {
  // specTemplate: để trang chi tiết hiển thị thông số theo nhóm, đúng thứ tự của danh mục
  const product = await Product.findOne({ slug: req.params.slug, isActive: true })
    .populate('categoryId', 'name slug specTemplate')
    .populate('brandId', 'name image');
  if (!product) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });

  // Lấy tồn kho theo từng cửa hàng (mô hình multi-store) - lọc bỏ cửa hàng đã ngừng hoạt động
  // (isActive=false): trước đây vẫn hiện trong danh sách chọn cửa hàng và cộng cả vào totalStock,
  // khiến khách có thể "mua" ở 1 cửa hàng đã đóng cửa.
  const inventoriesRaw = await StoreInventory.find({ productId: product._id }).populate({
    path: 'storeId',
    match: { isActive: true },
    select: 'name city address'
  });
  const inventories = inventoriesRaw.filter((inv) => inv.storeId);
  const totalStock = inventories.reduce((sum, inv) => sum + inv.stock, 0);

  // flattenMaps: specifications là kiểu Map - toObject() mặc định giữ nguyên dạng Map của JS, mà
  // JSON.stringify(Map) luôn ra "{}", nên trước đây tab "Thông số kỹ thuật" luôn trống dù có dữ liệu.
  res.json({ data: { ...product.toObject({ flattenMaps: true }), inventories, totalStock } });
});

// @route GET /api/products/:id/related
const getRelatedProducts = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });

  const related = await Product.find({
    _id: { $ne: product._id },
    categoryId: product.categoryId,
    isActive: true
  }).limit(8);
  res.json({ data: related });
});

// @route POST /api/products/compare
const compareProducts = asyncHandler(async (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length < 2) {
    return res.status(400).json({ message: 'Cần chọn tối thiểu 2 sản phẩm để so sánh' });
  }
  // Cùng giới hạn với trang so sánh (tối đa 4); mã sai định dạng trả 400 thay vì lỗi truy vấn
  if (ids.length > 4) return res.status(400).json({ message: 'Chỉ so sánh được tối đa 4 sản phẩm' });
  if (!ids.every((id) => typeof id === 'string' && mongoose.isValidObjectId(id))) {
    return res.status(400).json({ message: 'Mã sản phẩm không hợp lệ' });
  }
  const products = await Product.find({ _id: { $in: ids }, isActive: true }).populate(
    'categoryId',
    'name slug specTemplate'
  );
  // KAN-58: chỉ so sánh sản phẩm cùng danh mục (VD máy tính bảng với balo cho bảng thông số vô nghĩa)
  const categories = new Set(products.map((p) => String(p.categoryId?._id || p.categoryId || '')));
  if (categories.size > 1) return res.status(400).json({ message: 'Chỉ có thể so sánh các sản phẩm cùng danh mục' });
  // KAN-59: cùng danh mục "Phụ kiện" nhưng khác loại (balo với chuột) cũng không so sánh
  const kinds = new Set(products.map((p) => compareKind(p).key));
  if (kinds.size > 1) return res.status(400).json({ message: 'Chỉ có thể so sánh các sản phẩm cùng loại (VD: chuột với chuột, sạc dự phòng với sạc dự phòng)' });
  res.json({ data: products });
});

// ---------- ADMIN ----------

// Trường do hệ thống tự tính (từ đơn đã giao, đánh giá, từ khóa tìm kiếm) - không nhận từ người sửa sản phẩm,
// nếu không nhân viên có quyền sản phẩm có thể tự đặt "đã bán" / điểm đánh giá giả.
const SYSTEM_FIELDS = ['_id', 'slug', 'soldCount', 'ratingAverage', 'ratingCount', 'searchTokens', 'createdAt', 'updatedAt'];
const editableFields = (body) => Object.fromEntries(Object.entries(body || {}).filter(([k]) => !SYSTEM_FIELDS.includes(k)));
const validVat = v => typeof v === 'number' && Number.isFinite(v) && v>=0 && v<=100 && Math.abs(v*100-Math.round(v*100))<1e-8;

// SỬA LỖI (KAN-36 / TS_081): 2 sản phẩm khác nhau cùng tên "Sạc dự phòng 20000mAh" khiến khách không phân biệt được
// khi tìm kiếm / so sánh -> tên sản phẩm phải là duy nhất (không phân biệt hoa thường, khoảng trắng thừa)
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const duplicateTitleMessage = (title) => `Đã có sản phẩm tên "${title}", vui lòng đặt tên khác (VD: thêm thương hiệu hoặc model) để khách phân biệt`;
async function duplicateTitle(title, excludeId) {
  const name = typeof title === 'string' ? title.trim().replace(/\s+/g, ' ') : '';
  if (!name) return null; // thiếu tên -> để kiểm tra bắt buộc báo lỗi như cũ
  const pattern = new RegExp(`^\\s*${name.split(' ').map(escapeRegex).join('\\s+')}\\s*$`, 'i');
  const hit = await Product.findOne({ title: pattern, ...(excludeId ? { _id: { $ne: excludeId } } : {}) }).select('title');
  return hit ? duplicateTitleMessage(hit.title) : null;
}

const createProduct = asyncHandler(async (req, res) => {
  const body = req.body;
  const dup = await duplicateTitle(body?.title);
  if (dup) return res.status(409).json({ message: dup });
  if (body.vatRate !== undefined && !validVat(body.vatRate)) return res.status(400).json({ message: 'VAT phải từ 0–100%, tối đa 2 chữ số thập phân' });
  if (body.vatRate === undefined) body.vatRate = (await require('../models/Setting').findOne())?.vatRate ?? 10;
  const slug = makeSlug(body.title) + '-' + Date.now().toString().slice(-5);
  const product = await Product.create({ ...editableFields(body), slug });
  res.status(201).json({ data: product });
});

const updateProduct = asyncHandler(async (req, res) => {
  if (req.body.vatRate !== undefined && !validVat(req.body.vatRate)) return res.status(400).json({ message: 'VAT phải từ 0–100%, tối đa 2 chữ số thập phân' });
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
  if (req.body.title !== undefined) {
    const dup = await duplicateTitle(req.body.title, product._id); // KAN-36: đổi tên trùng sản phẩm khác
    if (dup) return res.status(409).json({ message: dup });
  }

  // Phiên bản bị xóa khỏi danh sách: chỉ cho xóa khi không còn hàng ở bất kỳ cửa hàng nào - nếu không,
  // tồn kho đó "mồ côi" (trỏ tới phiên bản không còn tồn tại). Muốn ngừng bán thì tắt isActive.
  // Phiên bản giữ lại PHẢI gửi kèm _id cũ, nếu không sẽ bị coi là xóa + tạo mới (mất liên kết tồn kho).
  let removedIds = [];
  if (Array.isArray(req.body.variants)) {
    const keptIds = new Set(req.body.variants.filter((v) => v._id).map((v) => String(v._id)));
    removedIds = product.variants.filter((v) => !keptIds.has(String(v._id))).map((v) => v._id);
    if (removedIds.length) {
      const stocked = await StoreInventory.countDocuments({ productId: product._id, variantId: { $in: removedIds }, stock: { $gt: 0 } });
      if (stocked > 0) {
        return res.status(400).json({
          message: 'Không thể xóa phiên bản còn hàng trong kho - hãy tắt "Đang bán" của phiên bản đó thay vì xóa'
        });
      }
    }
  }

  Object.assign(product, editableFields(req.body));
  await product.save();
  if (removedIds.length) await StoreInventory.deleteMany({ productId: product._id, variantId: { $in: removedIds } });
  res.json({ data: product });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
  product.isActive = false;
  await product.save();
  res.json({ message: 'Đã ẩn sản phẩm khỏi cửa hàng' });
});

// ---------- XÓA VĨNH VIỄN ----------
// Chỉ cho xóa hẳn sản phẩm CHƯA từng phát sinh giao dịch: đơn hàng, phiếu bảo hành, đánh giá đều lưu
// tham chiếu tới sản phẩm - xóa đi sẽ làm hỏng lịch sử đơn/bảo hành và sai thống kê. Sản phẩm đã có giao
// dịch thì dùng "Ẩn" (deleteProduct ở trên). Dùng cho trường hợp tạo nhầm / nhập trùng.
async function productUsage(productId) {
  const [orders, warranties, reviews] = await Promise.all([
    Order.countDocuments({ 'items.productId': productId }),
    Warranty.countDocuments({ productId }),
    Review.countDocuments({ productId })
  ]);
  return { orders, warranties, reviews, deletable: orders + warranties + reviews === 0 };
}

// @route GET /api/products/:id/delete-check (admin) -> cho biết có xóa vĩnh viễn được không và vì sao
const checkPermanentDelete = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Mã sản phẩm không hợp lệ' });
  const product = await Product.findById(req.params.id).select('title');
  if (!product) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
  res.json({ data: { title: product.title, ...(await productUsage(product._id)) } });
});

// @route DELETE /api/products/:id/permanent { confirm: <tên sản phẩm> } (admin)
const deleteProductPermanently = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Mã sản phẩm không hợp lệ' });
  const product = await Product.findById(req.params.id).select('title');
  if (!product) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
  // Bắt gõ lại đúng tên sản phẩm -> chặn bấm nhầm hoặc gọi API vô tình
  if (String(req.body?.confirm || '').trim() !== product.title.trim()) {
    return res.status(400).json({ message: 'Tên xác nhận không khớp với tên sản phẩm' });
  }
  const usage = await productUsage(product._id);
  if (!usage.deletable) {
    return res.status(409).json({
      message: `Không thể xóa vĩnh viễn: sản phẩm đã có ${usage.orders} đơn hàng, ${usage.warranties} phiếu bảo hành, ${usage.reviews} đánh giá. Hãy dùng "Ẩn" để ngừng bán.`,
      data: usage
    });
  }

  const id = product._id;
  await withTransaction(async (session) => {
    const opt = session ? { session } : {};
    // Kiểm tra lại trong transaction: tránh trường hợp vừa có đơn mới đặt giữa lúc kiểm tra và lúc xóa
    if (session && (await Order.exists({ 'items.productId': id }).session(session))) {
      throw new BusinessError(409, 'Sản phẩm vừa phát sinh đơn hàng - không thể xóa vĩnh viễn');
    }
    await StoreInventory.deleteMany({ productId: id }, opt);
    await Question.deleteMany({ productId: id }, opt);
    await Cart.updateMany({ 'items.productId': id }, { $pull: { items: { productId: id } } }, opt);
    await User.updateMany({ favoriteProductIds: id }, { $pull: { favoriteProductIds: id } }, opt);
    await ProductCollection.updateMany({ productIds: id }, { $pull: { productIds: id } }, opt);
    await Post.updateMany({ relatedProductIds: id }, { $pull: { relatedProductIds: id } }, opt);
    await Product.deleteOne({ _id: id }, opt);
  }).catch((err) => {
    if (err instanceof BusinessError) err.statusCode = err.status; // errorMiddleware đọc statusCode
    throw err;
  });
  res.json({ message: `Đã xóa vĩnh viễn sản phẩm "${product.title}"` });
});

module.exports = {
  getHomeStats,
  getConfigPriceCheck,
  checkPermanentDelete,
  deleteProductPermanently,
  getFilterRanges,
  getProducts,
  getProductBySlug,
  getRelatedProducts,
  compareProducts,
  createProduct,
  updateProduct,
  deleteProduct
};
