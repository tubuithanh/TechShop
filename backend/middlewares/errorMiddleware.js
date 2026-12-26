// =====================================================================================================
// middlewares/errorMiddleware.js - 2 middleware đặt CUỐI app.js:
//   notFound: không route nào khớp URL -> trả 404
//   errorHandler: mọi lỗi (throw trong asyncHandler hoặc next(err)) đổ về đây -> trả JSON { message } thống nhất
// =====================================================================================================

const { translateMongooseError, notFoundMessageForCast } = require('../utils/validationMessage'); // lỗi Mongoose -> thông báo tiếng Việt

// Middleware xử lý route không tồn tại
const notFound = (req, res, next) => {
  res.status(404).json({ message: `Không tìm thấy đường dẫn: ${req.originalUrl}` }); // báo rõ URL nào không có
};

// Middleware xử lý lỗi tập trung - Express nhận biết middleware lỗi nhờ ĐỦ 4 tham số (err, req, res, next)
const errorHandler = (err, req, res, next) => {
  console.error('[ERROR]', err.message); // ghi log lỗi ở server
  // Controller hay đặt res.status(400) rồi throw new Error(...) -> giữ mã đó; chưa đặt (vẫn 200) thì coi là lỗi hệ thống 500
  let statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  // Lỗi có gắn sẵn err.statusCode hợp lệ (400..599) thì ưu tiên mã đó
  if (Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode <= 599) statusCode = err.statusCode;
  // Lỗi validate/ép kiểu dữ liệu của Mongoose là lỗi do dữ liệu đầu vào, không phải lỗi hệ thống
  if (err.name === 'ValidationError' || err.name === 'CastError') statusCode = 400; // VD: dữ liệu gửi lên sai kiểu
  // Lỗi kiểm tra dữ liệu của Mongoose là tiếng Anh kỹ thuật ("Path `title` is required") -> đổi sang tiếng Việt (KAN-31 / TS_056)
  let friendly = translateMongooseError(err);
  // SỬA LỖI (KAN-28 / TS_021, KAN-52 / TS_097): mã trên đường dẫn sai định dạng (GET /orders/abc, PUT /brands/abc...)
  // trước đây trả 400 "Cast to ObjectId failed ... for model Order" kèm stack -> nay 404 "Không tìm thấy đơn hàng"
  const notFoundMsg = notFoundMessageForCast(err);
  if (notFoundMsg) {
    statusCode = 404;
    friendly = notFoundMsg;
  }
  res.status(statusCode).json({ // trả JSON cho frontend
    message: friendly || err.message || 'Lỗi hệ thống, vui lòng thử lại sau', // thông báo hiển thị cho người dùng
    // chỉ lộ chi tiết lỗi HỆ THỐNG (5xx) khi lập trình; lỗi do dữ liệu người dùng (4xx) không trả stack (KAN-28)
    stack: process.env.NODE_ENV === 'production' || statusCode < 500 ? undefined : err.stack
  });
};

module.exports = { notFound, errorHandler }; // xuất cho app.js
