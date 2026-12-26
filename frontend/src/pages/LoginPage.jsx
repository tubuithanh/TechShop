import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Container, Form, Button, Alert } from 'react-bootstrap';
import DemoAccounts from '../components/DemoAccounts';
import { useAuth } from '../store/AuthContext';
import { validateEmail } from '../utils/customerValidation'; // thông báo kiểm tra tiếng Việt (KAN-39)

const ZALO_ERROR_MESSAGES = {
  zalo_failed: 'Đăng nhập bằng Zalo thất bại, vui lòng thử lại',
  account_locked: 'Tài khoản Zalo này đã bị khóa',
  zalo_profile_failed: 'Không lấy được hồ sơ Zalo (tên/ảnh đại diện), vui lòng thử lại',
  zalo_complete_failed: 'Máy chủ không hoàn tất được đăng nhập bằng Zalo'
};

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  // Vừa đặt lại mật khẩu xong (từ trang Quên mật khẩu): điền sẵn email và báo thành công
  const resetMessage = location.state?.resetMessage;
  const [form, setForm] = useState({ email: location.state?.email || '', password: '' });
  const zaloError = ZALO_ERROR_MESSAGES[searchParams.get('error')];
  const zaloReason = location.state?.zaloReason;
  // Trang cần quay lại sau khi đăng nhập (do PrivateRoute / phiên hết hạn chuyển tới). Chỉ nhận đường dẫn nội bộ
  // "/..." (không nhận "//site-khac" hay "http..." để không bị lợi dụng chuyển hướng ra ngoài)
  const fromPath = location.state?.from || searchParams.get('from') || '';
  const isInternal = fromPath.startsWith('/') && !fromPath.startsWith('//') && !fromPath.startsWith('/\\');
  const returnPath = isInternal && !fromPath.startsWith('/login') ? fromPath : '/';
  const [error, setError] = useState(zaloError ? `${zaloError}${zaloReason ? ` - Chi tiết: ${zaloReason}` : ''}` : '');
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({}); // lỗi từng ô (tiếng Việt), KAN-39

  const handleZaloLogin = () => {
    // Điều hướng cả trang (không phải gọi API bằng axios) nên phải ghép URL đầy đủ của backend -
    // lúc dev local VITE_API_URL không đặt, dùng lại '/api' tương đối qua Vite proxy như cũ.
    const apiBase = import.meta.env.VITE_API_URL || '/api';
    window.location.href = `${apiBase}/auth/zalo/login`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    // SỬA LỖI (KAN-39 / TS_084): tự kiểm tra bằng tiếng Việt (form đặt noValidate để trình duyệt không hiện thông báo tiếng Anh)
    const errs = { email: validateEmail(form.email), password: form.password ? null : 'Vui lòng nhập mật khẩu' };
    setFieldErrors(errs);
    if (errs.email || errs.password) return;
    setLoading(true);
    try {
      const u = await login(form);
      // Quản trị / nhân viên không có trang cần quay lại -> vào thẳng "Dashboard" theo vị trí
      const staffHome = ['admin', 'staff'].includes(u?.role) && returnPath === '/' ? '/admin/workspace' : returnPath;
      navigate(staffHome, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container style={{ maxWidth: '28rem' }} className="py-5">
      <h1 className="fs-4 fw-bold mb-4 text-center">Đăng nhập</h1>
      <Form noValidate onSubmit={handleSubmit} className="d-flex flex-column gap-3">
        <Form.Group>
          <Form.Label className="small fw-medium">Email</Form.Label>
          <Form.Control
            type="email"
            required
            value={form.email}
            isInvalid={!!fieldErrors.email}
            onChange={(e) => { setForm({ ...form, email: e.target.value }); setFieldErrors((f) => ({ ...f, email: null })); }}
          />
          <Form.Control.Feedback type="invalid">{fieldErrors.email}</Form.Control.Feedback>
        </Form.Group>
        <Form.Group>
          <div className="d-flex justify-content-between align-items-baseline">
            <Form.Label className="small fw-medium">Mật khẩu</Form.Label>
            <Link to="/forgot-password" className="small text-primary">
              Quên mật khẩu?
            </Link>
          </div>
          <Form.Control
            type="password"
            required
            value={form.password}
            isInvalid={!!fieldErrors.password}
            onChange={(e) => { setForm({ ...form, password: e.target.value }); setFieldErrors((f) => ({ ...f, password: null })); }}
          />
          <Form.Control.Feedback type="invalid">{fieldErrors.password}</Form.Control.Feedback>
        </Form.Group>
        {resetMessage && !error && (
          <Alert variant="success" className="small py-2 mb-0">
            {resetMessage}
          </Alert>
        )}
        {error && (
          <Alert variant="danger" className="small py-2 mb-0">
            {error}
          </Alert>
        )}
        <Button type="submit" variant="primary" disabled={loading} className="w-100 fw-medium py-2">
          {loading ? 'Đang xử lý...' : 'Đăng nhập'}
        </Button>
      </Form>

      <div className="d-flex align-items-center gap-2 my-3">
        <hr className="flex-grow-1 my-0" />
        <span className="small text-muted">hoặc</span>
        <hr className="flex-grow-1 my-0" />
      </div>
      <Button
        type="button"
        variant="outline-primary"
        onClick={handleZaloLogin}
        className="w-100 fw-medium py-2 d-flex align-items-center justify-content-center gap-2"
        style={{ borderColor: '#0068ff', color: '#0068ff' }}
      >
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
          <rect width="48" height="48" rx="10" fill="#0068ff" />
          <text x="24" y="31" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight="700" fontSize="17" fill="#fff">
            Za
          </text>
        </svg>
        Đăng nhập bằng Zalo
      </Button>

      <p className="small text-center mt-3">
        Chưa có tài khoản?{' '}
        <Link to="/register" className="text-primary text-decoration-underline">
          Đăng ký ngay
        </Link>
      </p>
      <DemoAccounts onPick={({ email, password }) => { setForm({ email, password }); setError(''); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
    </Container>
  );
}
