import { useEffect, useState } from 'react';
import { Alert, Button, Table } from 'react-bootstrap';
import { ExclamationTriangleFill } from 'react-bootstrap-icons';
import api from '../../services/api';

const vnd = (n) => `${Number(n || 0).toLocaleString('vi-VN')}đ`;

// SỬA LỖI (KAN-45 / TS_090): cảnh báo trong trang quản trị khi cùng dòng máy mà bản cấu hình cao (RAM / SSD / kích thước
// lớn hơn) lại rẻ hơn bản cấu hình thấp. refreshKey đổi (sau khi lưu sản phẩm) thì kiểm tra lại.
export default function ConfigPriceWarning({ refreshKey }) {
  const [result, setResult] = useState(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let ignore = false;
    api.get('/products/admin/config-price-check')
      .then(({ data }) => { if (!ignore) setResult(data.data); })
      .catch(() => { if (!ignore) setResult(null); }); // không có quyền / lỗi mạng -> không hiện cảnh báo
    return () => { ignore = true; };
  }, [refreshKey]);
  if (!result?.count) return null;
  return (
    <Alert variant="warning" className="small" data-testid="config-price-warning">
      <div className="d-flex align-items-center gap-2 flex-wrap">
        <ExclamationTriangleFill />
        <strong>{result.count} cặp sản phẩm có giá ngược cấu hình</strong>
        <span>- bản cấu hình cao hơn đang rẻ hơn bản cấu hình thấp cùng dòng máy.</span>
        <Button size="sm" variant="outline-dark" className="ms-auto py-0" onClick={() => setOpen((v) => !v)}>
          {open ? 'Ẩn danh sách' : 'Xem danh sách'}
        </Button>
      </div>
      {open && (
        <Table size="sm" responsive className="mt-2 mb-0 bg-white">
          <thead>
            <tr><th>Dòng máy</th><th>Cấu hình cao</th><th>Giá</th><th>Cấu hình thấp</th><th>Giá</th></tr>
          </thead>
          <tbody>
            {result.pairs.map((p) => (
              <tr key={`${p.higher._id}-${p.lower._id}`}>
                <td>{p.model}</td>
                <td>{p.higher.config}</td>
                <td className="text-danger fw-semibold">{vnd(p.higher.price)}</td>
                <td>{p.lower.config}</td>
                <td>{vnd(p.lower.price)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </Alert>
  );
}
