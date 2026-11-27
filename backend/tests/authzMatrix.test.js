// M3 – Phân quyền: liệt kê TOÀN BỘ API quản trị trong app và gọi thử bằng 3 loại người gọi:
// không đăng nhập (phải 401), khách hàng (phải 401/403), nhân viên KHÔNG có quyền nào (phải 403).
// "API quản trị" = đường dẫn có đoạn /admin, hoặc thuộc nhóm chỉ dành cho nhân viên,
// hoặc là thao tác ghi (POST/PUT/PATCH/DELETE) lên dữ liệu danh mục / cấu hình.
require('./setup');
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const Admin = require('../models/Admin');
const { registerUser } = require('./helpers');

// Lấy danh sách route từ router của Express (mount tĩnh dạng /api/xxx)
function listRoutes() {
  const out = [];
  const mountOf = (layer) => layer.regexp.source.replace('^', '').replace('\\/?(?=\\/|$)', '').replace(/\\\//g, '/').replace(/\/\?\$$|\$$/, '');
  for (const layer of app._router.stack) {
    if (layer.name !== 'router' || !layer.handle.stack) continue;
    const base = mountOf(layer);
    if (!base.startsWith('/api/')) continue;
    for (const l of layer.handle.stack) {
      if (!l.route) continue;
      for (const m of Object.keys(l.route.methods)) out.push({ method: m.toUpperCase(), path: base + (l.route.path === '/' ? '' : l.route.path) });
    }
  }
  return out;
}

const STAFF_ONLY = /^\/api\/(staff|staff-reports|permission-groups|audit-logs|dashboard|store-health|workspace|deliveries|express|einvoices\/(?!lookup))/;
const CATALOG_WRITE = /^\/api\/(products|categories|brands|stores|store-inventories|slides|posts|collections|vouchers|promotions|settings|locations)(\/|$)/;
const isAdminApi = ({ method, path }) => /\/admin(\/|$)/.test(path) || STAFF_ONLY.test(path) || (method !== 'GET' && CATALOG_WRITE.test(path));

// Ngoại lệ có chủ đích (nằm trong nhóm trên theo đường dẫn nhưng KHÔNG phải chức năng quản trị):
const PUBLIC = { // ai cũng gọi được
  'POST /api/products/compare': 'so sánh sản phẩm (trang khách)',
  'GET /api/express/active': 'khung giờ giao hỏa tốc đang mở (trang thanh toán)',
  'GET /api/deliveries/track/:code': 'tra cứu vận đơn bằng mã',
  'GET /api/deliveries/track/:code/photos/:evidenceId': 'ảnh giao hàng của vận đơn tra cứu',
};
const LOGGED_IN = { // mọi tài khoản đã đăng nhập; controller tự lọc theo chủ sở hữu
  'POST /api/products/questions/:questionId/answers': 'trả lời câu hỏi sản phẩm',
  'POST /api/vouchers/validate': 'khách kiểm tra mã giảm giá',
  'POST /api/posts/:id/comments': 'bình luận bài viết',
  'GET /api/einvoices/by-order/:orderId': 'hóa đơn của đơn hàng (khách chỉ xem đơn của mình)',
  'GET /api/deliveries/:orderId/tracking': 'hành trình đơn (khách chỉ xem đơn của mình)',
  'POST /api/products/:productId/reviews': 'khách viết đánh giá (đơn đã giao)',
  'PUT /api/products/:productId/reviews/:reviewId': 'khách sửa đánh giá của mình',
  'POST /api/products/:productId/reviews/:reviewId/helpful': 'bấm "hữu ích"',
  'POST /api/products/:productId/questions': 'khách đặt câu hỏi',
  'POST /api/express/check': 'kiểm tra giao hỏa tốc lúc thanh toán',
};
const ANY_STAFF = { // mọi nhân viên, dữ liệu của chính mình
  'GET /api/workspace': 'trang làm việc theo vai trò',
  'GET /api/permission-groups/catalog': 'danh mục tên quyền (không chứa dữ liệu)',
  'GET /api/staff-reports/me': 'báo cáo của tôi', 'GET /api/staff-reports/me/sales': 'doanh số của tôi',
  'GET /api/staff/me/stores': 'chi nhánh tôi được làm việc',
};
// Kiểm tra quyền trong controller theo nhân viên đích -> gọi bằng id nhân viên có thật
const TARGET_STAFF = /^\/api\/staff-reports\/staff\/:id/;

test('TC-M3: mọi API quản trị chặn người không đăng nhập (401), khách hàng và nhân viên không có quyền (403)', async () => {
  const customer = (await registerUser()).body.accessToken;
  await Admin.create({ name: 'NV trống quyền', email: 'noperm@example.com', password: 'staff123', role: 'staff' });
  const staff = (await request(app).post('/api/auth/login').send({ email: 'noperm@example.com', password: 'staff123' })).body.accessToken;
  expect(customer).toBeTruthy(); expect(staff).toBeTruthy();

  const other = await Admin.create({ name: 'NV khác', email: 'other@example.com', password: 'staff123', role: 'staff' });
  const id = new mongoose.Types.ObjectId().toString();
  const call = (r, token) => {
    const req = request(app)[r.method.toLowerCase()](r.path.replace(/:\w+\??/g, TARGET_STAFF.test(r.path) ? String(other._id) : id));
    if (token) req.set('Authorization', `Bearer ${token}`);
    return req.send({});
  };
  const routes = listRoutes().filter(isAdminApi);
  const fail = { anon: [], customer: [], staff: [] };
  let checked = 0;
  for (const r of routes) {
    const key = `${r.method} ${r.path}`;
    if (PUBLIC[key]) continue;
    checked++;
    if ((await call(r)).statusCode !== 401) fail.anon.push(key);
    if (LOGGED_IN[key]) continue;
    if (![401, 403].includes((await call(r, customer)).statusCode)) fail.customer.push(key);
    if (ANY_STAFF[key]) continue;
    const s = (await call(r, staff)).statusCode;
    if (s !== 403) fail.staff.push(`${key} -> ${s}`);
  }
  const exceptions = Object.keys(PUBLIC).length + Object.keys(LOGGED_IN).length + Object.keys(ANY_STAFF).length;
  console.log(`[M3] ${listRoutes().length} route | ${routes.length} API quản trị theo đường dẫn, ${exceptions} ngoại lệ có chủ đích | kiểm ${checked} API | lọt: không đăng nhập ${fail.anon.length}, khách ${fail.customer.length}, NV không quyền ${fail.staff.length}`);
  expect(fail).toEqual({ anon: [], customer: [], staff: [] });
}, 120000);
