// App.jsx - xem chú thích từng dòng bên dưới
import { lazy, Suspense } from 'react'; // tách gói theo trang: trang nào mở mới tải code trang đó (giảm thời gian tải trang chủ)
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'; // định tuyến: URL -> trang
import { AuthProvider, useAuth } from './store/AuthContext'; // trạng thái đăng nhập
import { CartProvider } from './store/CartContext'; // giỏ hàng
import { SettingsProvider, useSettings } from './store/SettingsContext'; // cấu hình website (tên, màu, bảo trì...)

import Header from './components/Header';
import Footer from './components/Footer';
import PrivateRoute from './components/PrivateRoute'; // chặn trang cần đăng nhập / quyền
import ChatWidget from './components/ChatWidget'; // khung chat hỗ trợ góc màn hình
import CompareBar from './components/CompareBar'; // thanh so sánh sản phẩm
import NotFoundPage from './pages/NotFoundPage';
import MobileBottomNav from './components/MobileBottomNav';
import MaintenancePage from './pages/MaintenancePage'; // trang "đang bảo trì"

import HomePage from './pages/HomePage';
const ProductListPage = lazy(() => import('./pages/ProductListPage'));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage'));
const CartPage = lazy(() => import('./pages/CartPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const PaymentReturnPage = lazy(() => import('./pages/PaymentReturnPage'));
const WarrantyLookupPage = lazy(() => import('./pages/WarrantyLookupPage'));
const ReturnPolicyPage = lazy(() => import('./pages/PolicyPages').then((m) => ({ default: m.ReturnPolicyPage })));
const WarrantyPolicyPage = lazy(() => import('./pages/PolicyPages').then((m) => ({ default: m.WarrantyPolicyPage })));
const ShippingPolicyPage = lazy(() => import('./pages/PolicyPages').then((m) => ({ default: m.ShippingPolicyPage })));
const PaymentPolicyPage = lazy(() => import('./pages/PolicyPages').then((m) => ({ default: m.PaymentPolicyPage })));
const BuyingGuidePage = lazy(() => import('./pages/PolicyPages').then((m) => ({ default: m.BuyingGuidePage })));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const ZaloFinishPage = lazy(() => import('./pages/ZaloFinishPage'));
const OrderDetailPage = lazy(() => import('./pages/OrderDetailPage'));
const ShipmentTrackingPage = lazy(() => import('./pages/ShipmentTrackingPage'));
const ComparePage = lazy(() => import('./pages/ComparePage'));
const TermsPage = lazy(() => import('./pages/TermsPage'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'));
const StoreLocatorPage = lazy(() => import('./pages/StoreLocatorPage'));
const PromotionsPage = lazy(() => import('./pages/PromotionsPage'));
const ArticleListPage = lazy(() => import('./pages/PostListPage'));
const ArticleDetailPage = lazy(() => import('./pages/PostDetailPage'));

const AccountLayout = lazy(() => import('./pages/account/AccountLayout'));
const ProfilePage = lazy(() => import('./pages/account/ProfilePage'));
const AddressBookPage = lazy(() => import('./pages/account/AddressBookPage'));
const WishlistPage = lazy(() => import('./pages/account/WishlistPage'));
const LoyaltyPage = lazy(() => import('./pages/account/LoyaltyPage'));
const MyOrdersPage = lazy(() => import('./pages/MyOrdersPage'));
const MyWarrantiesPage = lazy(() => import('./pages/MyWarrantiesPage'));
const MyVouchersPage = lazy(() => import('./pages/account/MyVouchersPage'));
const NotificationsPage = lazy(() => import('./pages/account/NotificationsPage'));

const AdminLayout = lazy(() => import('./pages/admin/AdminLayout')); // khung trang quản trị (menu trái + thanh trên)
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminAnalyticsPage = lazy(() => import('./pages/admin/AdminAnalyticsPage'));
const AdminPromotionsPage = lazy(() => import('./pages/admin/AdminPromotionsPage'));
const AdminWarrantyCardsPage = lazy(() => import('./pages/admin/AdminWarrantyCardsPage'));
const AdminStaffDetailPage = lazy(() => import('./pages/admin/AdminStaffDetailPage'));
const AdminStoresPage = lazy(() => import('./pages/admin/AdminStoresPage'));
const AdminStaffPerformancePage = lazy(() => import('./pages/admin/AdminStaffPerformancePage'));
const AdminStaffReportsPage = lazy(() => import('./pages/admin/AdminStaffReportsPage'));
const AdminExpressPage = lazy(() => import('./pages/admin/AdminExpressPage'));
const AdminStoreHealthPage = lazy(() => import('./pages/admin/AdminStoreHealthPage'));
const AdminEInvoicesPage = lazy(() => import('./pages/admin/AdminEInvoicesPage'));
const AdminWorkspacePage = lazy(() => import('./pages/admin/AdminWorkspacePage'));
const EInvoiceLookupPage = lazy(() => import('./pages/EInvoiceLookupPage'));
const MyReportPage = lazy(() => import('./pages/admin/StaffReportPages').then((m) => ({ default: m.MyReportPage })));
const StaffReportDetailPage = lazy(() => import('./pages/admin/StaffReportPages').then((m) => ({ default: m.StaffReportDetailPage })));
const AdminProductsPage = lazy(() => import('./pages/admin/AdminProductsPage'));
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage'));
const AdminWarrantiesPage = lazy(() => import('./pages/admin/AdminWarrantiesPage'));
const AdminCustomersPage = lazy(() => import('./pages/admin/AdminCustomersPage'));
const AdminVouchersPage = lazy(() => import('./pages/admin/AdminVouchersPage'));
const AdminReviewsPage = lazy(() => import('./pages/admin/AdminReviewsPage'));
const AdminInventoryPage = lazy(() => import('./pages/admin/AdminInventoryPage'));
const AdminArticlesPage = lazy(() => import('./pages/admin/AdminArticlesPage'));
const AdminChatPage = lazy(() => import('./pages/admin/AdminChatPage'));
const AdminAuditLogPage = lazy(() => import('./pages/admin/AdminAuditLogPage'));
const AdminLocationsPage = lazy(() => import('./pages/admin/AdminLocationsPage'));
const AdminSlidesPage = lazy(() => import('./pages/admin/AdminSlidesPage'));
import SeasonalEffect from './components/SeasonalEffect';
import TitleManager from './components/TitleManager'; // đổi tiêu đề tab trình duyệt theo trang
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'));
const AdminStaffPage = lazy(() => import('./pages/admin/AdminStaffPage'));
const AdminPermissionGroupsPage = lazy(() => import('./pages/admin/AdminPermissionGroupsPage'));
const AdminDeliveriesPage = lazy(() => import('./pages/admin/AdminDeliveriesPage'));
const AdminMyDeliveriesPage = lazy(() => import('./pages/admin/AdminMyDeliveriesPage'));
const AdminPosPage = lazy(() => import('./pages/admin/AdminPosPage'));

// Chặn truy cập toàn site khi bật chế độ bảo trì (Admin > Cấu hình hệ thống), trừ trang /login
// (để admin/staff vẫn đăng nhập được và tự tắt bảo trì) và các tài khoản admin/staff đã đăng nhập.
function MaintenanceGate({ children }) {
  const { settings, loading: settingsLoading } = useSettings(); // đổi tên biến loading để không trùng
  const { user, loading: authLoading } = useAuth();
  const location = useLocation();

  if (settingsLoading || authLoading) return null; // chưa biết cấu hình / người dùng -> chưa vẽ gì

  const isStaffOrAdmin = user && ['admin', 'staff'].includes(user.role); // nhân viên / admin vẫn vào được khi bảo trì
  if (settings.maintenanceMode && !isStaffOrAdmin && !['/login', '/zalo-finish'].includes(location.pathname)) { // bảo trì: khách chỉ thấy trang bảo trì (trừ trang đăng nhập)
    return <MaintenancePage message={settings.maintenanceMessage} />;
  }
  return children;
}

function StorefrontLayout({ children }) { // khung trang bán hàng: đầu trang + nội dung + chân trang
  const { settings } = useSettings();
  return (
    <div className="d-flex flex-column min-vh-100 bg-light site-body">
      <SeasonalEffect effect={settings.theme?.effect} />
      <Header />
      <div className="flex-grow-1">{children}</div>
      <Footer />
      <ChatWidget />
      <CompareBar />
      <MobileBottomNav />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <SettingsProvider>
            <MaintenanceGate>
              <TitleManager />
              <Suspense fallback={<div className="text-center py-5 text-muted">Đang tải…</div>}>
              <Routes>
                <Route path="/van-chuyen/:code" element={<ShipmentTrackingPage />} />
                {/* ===== Trang khách hàng (public) ===== */}
                <Route path="/" element={<StorefrontLayout><HomePage /></StorefrontLayout>} />
                <Route path="/products" element={<StorefrontLayout><ProductListPage /></StorefrontLayout>} />
                <Route path="/products/:slug" element={<StorefrontLayout><ProductDetailPage /></StorefrontLayout>} />
                <Route path="/compare" element={<StorefrontLayout><ComparePage /></StorefrontLayout>} />
                <Route path="/cart" element={<StorefrontLayout><CartPage /></StorefrontLayout>} />
                <Route path="/login" element={<StorefrontLayout><LoginPage /></StorefrontLayout>} />
                <Route path="/register" element={<StorefrontLayout><RegisterPage /></StorefrontLayout>} />
                <Route path="/forgot-password" element={<StorefrontLayout><ForgotPasswordPage /></StorefrontLayout>} />
                <Route path="/zalo-finish" element={<ZaloFinishPage />} />
                <Route path="/terms" element={<StorefrontLayout><TermsPage /></StorefrontLayout>} />
                <Route path="/privacy" element={<StorefrontLayout><PrivacyPage /></StorefrontLayout>} />
                <Route path="/tra-cuu-hoa-don" element={<StorefrontLayout><EInvoiceLookupPage /></StorefrontLayout>} />
                <Route path="/tra-cuu-bao-hanh" element={<StorefrontLayout><WarrantyLookupPage /></StorefrontLayout>} />
                <Route path="/chinh-sach-doi-tra" element={<StorefrontLayout><ReturnPolicyPage /></StorefrontLayout>} />
                <Route path="/chinh-sach-bao-hanh" element={<StorefrontLayout><WarrantyPolicyPage /></StorefrontLayout>} />
                <Route path="/chinh-sach-giao-hang" element={<StorefrontLayout><ShippingPolicyPage /></StorefrontLayout>} />
                <Route path="/chinh-sach-thanh-toan" element={<StorefrontLayout><PaymentPolicyPage /></StorefrontLayout>} />
                <Route path="/huong-dan-mua-hang" element={<StorefrontLayout><BuyingGuidePage /></StorefrontLayout>} />
                <Route path="/stores" element={<StorefrontLayout><StoreLocatorPage /></StorefrontLayout>} />
                <Route path="/promotions" element={<StorefrontLayout><PromotionsPage /></StorefrontLayout>} />
                <Route path="/tin-tuc" element={<StorefrontLayout><ArticleListPage /></StorefrontLayout>} />
                <Route path="/tin-tuc/:slug" element={<StorefrontLayout><ArticleDetailPage /></StorefrontLayout>} />

                {/* ===== Cần đăng nhập ===== */}
                <Route
                  path="/checkout"
                  element={
                    <StorefrontLayout>
                      {/* SỬA LỖI: trước đây mọi tài khoản đăng nhập đều vào được (cả nhân viên / admin) nhưng backend chỉ cho
                          KHÁCH HÀNG có giỏ hàng và đặt hàng -> nhân viên vào chỉ thấy lỗi. Nay chỉ khách hàng. */}
                      <PrivateRoute roles={['customer']}>
                        <CheckoutPage />
                      </PrivateRoute>
                    </StorefrontLayout>
                  }
                />

                {/* Không bắt đăng nhập: phiên có thể đã hết hạn trong lúc khách ở trang VNPay; kết quả được
                    backend xác minh bằng chữ ký giao dịch nên không cần token */}
                <Route path="/payment/vnpay-return" element={<StorefrontLayout><PaymentReturnPage gateway="vnpay" /></StorefrontLayout>} />
                <Route path="/payment/momo-return" element={<StorefrontLayout><PaymentReturnPage gateway="momo" /></StorefrontLayout>} />

                {/* Trung tâm tài khoản - có sidebar chung (mục 1.1.7) */}
                <Route
                  path="/account"
                  element={
                    <StorefrontLayout>
                      <PrivateRoute roles={['customer']}>
                        <AccountLayout />
                      </PrivateRoute>
                    </StorefrontLayout>
                  }
                >
                  <Route path="profile" element={<ProfilePage />} />
                  <Route path="addresses" element={<AddressBookPage />} />
                  <Route path="wishlist" element={<WishlistPage />} />
                  <Route path="loyalty" element={<LoyaltyPage />} />
                  <Route path="orders" element={<MyOrdersPage />} />
                  <Route path="warranties" element={<MyWarrantiesPage />} />
                  <Route path="vouchers" element={<MyVouchersPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                </Route>
                <Route
                  path="/account/orders/:id"
                  element={
                    <StorefrontLayout>
                      <PrivateRoute>
                        <OrderDetailPage />
                      </PrivateRoute>
                    </StorefrontLayout>
                  }
                />

                {/* ===== Trang quản trị ===== */}
                <Route
                  path="/admin"
                  element={
                    <PrivateRoute roles={['admin', 'staff']}>
                      <AdminLayout />
                    </PrivateRoute>
                  }
                >
                  {/* Mỗi trang dưới đây khớp 1-1 với 1 permission key (utils/permissions.js) - staff
                      thiếu quyền tương ứng bị điều hướng ra khỏi trang thay vì thấy trang trống/lỗi.
                      audit-logs và settings KHÔNG có permissionPath - admin-only tuyệt đối. */}
                  <Route index element={<PrivateRoute permissionPath="/admin"><AdminDashboardPage /></PrivateRoute>} />
                  <Route path="analytics" element={<PrivateRoute permissionPath="/admin/analytics"><AdminAnalyticsPage /></PrivateRoute>} />
                  <Route path="products" element={<PrivateRoute permissionPath="/admin/products"><AdminProductsPage /></PrivateRoute>} />
                  <Route path="orders" element={<PrivateRoute permissionPath="/admin/orders"><AdminOrdersPage /></PrivateRoute>} />
                  <Route path="pos" element={<PrivateRoute permissionPath="/admin/pos"><AdminPosPage /></PrivateRoute>} />
                  <Route path="warranties" element={<PrivateRoute permissionPath="/admin/warranties"><AdminWarrantiesPage /></PrivateRoute>} />
                  <Route path="warranty-cards" element={<PrivateRoute permissionPath="/admin/warranty-cards"><AdminWarrantyCardsPage /></PrivateRoute>} />
                  <Route path="customers" element={<PrivateRoute permissionPath="/admin/customers"><AdminCustomersPage /></PrivateRoute>} />
                  <Route path="vouchers" element={<PrivateRoute permissionPath="/admin/vouchers"><AdminVouchersPage /></PrivateRoute>} />
                  <Route path="promotions" element={<PrivateRoute permissionPath="/admin/promotions"><AdminPromotionsPage /></PrivateRoute>} />
                  <Route path="reviews" element={<PrivateRoute permissionPath="/admin/reviews"><AdminReviewsPage /></PrivateRoute>} />
                  <Route path="inventory" element={<PrivateRoute permissionPath="/admin/inventory"><AdminInventoryPage /></PrivateRoute>} />
                  <Route path="articles" element={<PrivateRoute permissionPath="/admin/articles"><AdminArticlesPage /></PrivateRoute>} />
                  <Route path="chat" element={<PrivateRoute permissionPath="/admin/chat"><AdminChatPage /></PrivateRoute>} />
                  <Route path="deliveries" element={<PrivateRoute permissionPath="/admin/deliveries"><AdminDeliveriesPage /></PrivateRoute>} />
                  <Route path="my-deliveries" element={<PrivateRoute permissionPath="/admin/my-deliveries"><AdminMyDeliveriesPage /></PrivateRoute>} />
                  <Route path="audit-logs" element={<PrivateRoute roles={['admin']}><AdminAuditLogPage /></PrivateRoute>} />
                  <Route path="locations" element={<PrivateRoute roles={['admin']}><AdminLocationsPage /></PrivateRoute>} />
                  <Route path="slides" element={<PrivateRoute roles={['admin']}><AdminSlidesPage /></PrivateRoute>} />
                  <Route path="settings" element={<PrivateRoute roles={['admin']}><AdminSettingsPage /></PrivateRoute>} />
                  {/* Quản lý nhân viên/nhóm quyền là thao tác cấu trúc nhạy cảm - chỉ admin được vào
                      trang này (staff dù có quyền gì cũng không thấy được, tránh tự cấp thêm quyền). */}
                  <Route
                    path="staff"
                    element={
                      <PrivateRoute roles={['admin']}>
                        <AdminStaffPage />
                      </PrivateRoute>
                    }
                  />
                  <Route path="stores" element={<PrivateRoute roles={['admin']}><AdminStoresPage /></PrivateRoute>} />
                  <Route path="staff/:id" element={<PrivateRoute roles={['admin']}><AdminStaffDetailPage /></PrivateRoute>} />
                  {/* Báo cáo nhân viên: backend tự chặn theo phạm vi (admin / quản lý chi nhánh / chính mình) */}
                  <Route path="workspace" element={<PrivateRoute roles={['admin', 'staff']}><AdminWorkspacePage /></PrivateRoute>} />
                  <Route path="einvoices" element={<PrivateRoute permissionPath="/admin/einvoices"><AdminEInvoicesPage /></PrivateRoute>} />
                  <Route path="store-health" element={<PrivateRoute roles={['admin', 'staff']}><AdminStoreHealthPage /></PrivateRoute>} />
                  <Route path="express" element={<PrivateRoute permissionPath="/admin/express"><AdminExpressPage /></PrivateRoute>} />
                  <Route path="staff-reports" element={<PrivateRoute roles={['admin', 'staff']}><AdminStaffReportsPage /></PrivateRoute>} />
                  <Route path="staff-reports/:id" element={<PrivateRoute roles={['admin', 'staff']}><StaffReportDetailPage /></PrivateRoute>} />
                  <Route path="my-report" element={<PrivateRoute roles={['staff']}><MyReportPage /></PrivateRoute>} />
                  <Route path="staff-performance" element={<PrivateRoute roles={['admin']}><AdminStaffPerformancePage /></PrivateRoute>} />
                  <Route
                    path="permission-groups"
                    element={
                      <PrivateRoute roles={['admin']}>
                        <AdminPermissionGroupsPage />
                      </PrivateRoute>
                    }
                  />
                </Route>
                {/* Mọi đường dẫn không khớp trang nào -> trang 404 (trước đây ra trang trắng) */}
                <Route path="*" element={<StorefrontLayout><NotFoundPage /></StorefrontLayout>} />
              </Routes>
              </Suspense>
            </MaintenanceGate>
          </SettingsProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
