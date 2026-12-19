const express = require('express');
const router = express.Router();
const {
  getProducts,
  getFilterRanges,
  getHomeStats,
  getConfigPriceCheck,
  getProductBySlug,
  getRelatedProducts,
  compareProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  checkPermanentDelete,
  deleteProductPermanently
} = require('../controllers/productController');
const { getProductReviews, createReview, updateReview, toggleHelpful, eligibility } = require('../controllers/reviewController');
const { getQuestions, createQuestion, answerQuestion } = require('../controllers/questionController');
const { protect, authorize, can } = require('../middlewares/authMiddleware');
const { reviewLimiter, uploadLimiter } = require('../middlewares/rateLimits');
const { importFromUrl, importFromHtml } = require('../controllers/productImportController');

// includeInactive=true (xem cả sản phẩm đã ẩn) chỉ dành cho người quản lý sản phẩm
const manageViewOnly = (req, res, next) =>
  req.query.includeInactive === 'true' ? protect(req, res, () => can('products.manage')(req, res, next)) : next();
router.get('/', manageViewOnly, getProducts);
router.post('/compare', compareProducts);
// Khoảng giá / thông số thực tế cho thanh kéo lọc (đặt TRƯỚC '/:slug' để không bị hiểu nhầm là slug)
router.get('/filter-ranges', getFilterRanges);
router.get('/home-stats', getHomeStats); // số liệu trang chủ (KAN-47) - đặt trước '/:slug'
router.get('/admin/config-price-check', protect, can('products.manage'), getConfigPriceCheck); // giá ngược cấu hình (KAN-45)
router.get('/:slug', getProductBySlug);
router.get('/:id/related', getRelatedProducts);

router.get('/:productId/reviews', getProductReviews);
router.get('/:productId/review-eligibility', protect, eligibility);
router.post('/:productId/reviews', protect, reviewLimiter, createReview);
router.put('/:productId/reviews/:reviewId', protect, reviewLimiter, updateReview);
router.post('/:productId/reviews/:reviewId/helpful', protect, reviewLimiter, toggleHelpful); // khách bấm "Hữu ích"

router.get('/:productId/questions', getQuestions);
router.post('/:productId/questions', protect, createQuestion);
router.post('/questions/:questionId/answers', protect, answerQuestion);

// Nhập thông tin sản phẩm từ link thegioididong.com (trả bản nháp, không tự tạo sản phẩm). Dùng chung
// giới hạn tần suất với tải ảnh vì mỗi lần nhập tải về nhiều ảnh.
router.post('/import-url', protect, can('products.manage'), uploadLimiter, importFromUrl);
// Dự phòng khi máy chủ bị trang nguồn chặn: admin dán mã nguồn trang copy từ trình duyệt của mình
router.post('/import-html', protect, can('products.manage'), uploadLimiter, importFromHtml);
router.post('/', protect, can('products.manage'), createProduct);
router.put('/:id', protect, can('products.manage'), updateProduct);
router.delete('/:id', protect, authorize('admin'), deleteProduct);
// Xóa vĩnh viễn - chỉ sản phẩm chưa có đơn hàng / bảo hành / đánh giá (xem productController)
router.get('/:id/delete-check', protect, authorize('admin'), checkPermanentDelete);
router.delete('/:id/permanent', protect, authorize('admin'), deleteProductPermanently);

module.exports = router;

