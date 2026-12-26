import { Fragment, useEffect, useState } from 'react';
import { Container, Row, Col, Table, Button, Form } from 'react-bootstrap';
import { productService } from '../services/productService';
import { buildCompareGroups, getBestSpecValue } from '../utils/specs';
import ProductImage from '../components/ProductImage';
import { getCompare, removeCompare, toggleCompare, categoryOf } from '../utils/localLists';

function formatVND(value) {
  return value?.toLocaleString('vi-VN') + 'đ';
}

export default function ComparePage() {
  const [allProducts, setAllProducts] = useState([]);
  // Khởi tạo từ thanh so sánh nổi (nút "So sánh" trên card sản phẩm) - xem utils/localLists.js
  const [selectedIds, setSelectedIds] = useState(() => getCompare().map((p) => p._id));
  const [compareResult, setCompareResult] = useState([]);
  // Tìm theo tên (API tìm không dấu): trước đây chỉ chọn được trong 50 sản phẩm mới nhất
  const [keyword, setKeyword] = useState('');
  // giữ tên sản phẩm đã chọn khi đổi từ khóa
  const [selectedNames, setSelectedNames] = useState(() => Object.fromEntries(getCompare().map((p) => [p._id, p.title])));
  // KAN-58: danh mục của từng sản phẩm đã chọn -> chỉ so sánh cùng danh mục, gợi ý theo danh mục sản phẩm đầu tiên
  // KAN-59: so theo LOẠI (danh mục; riêng phụ kiện là loại phụ kiện: balo, chuột, sạc...) - xem utils/productKind.js
  const [selectedCats, setSelectedCats] = useState(() => Object.fromEntries(getCompare().map((p) => [p._id, p.categoryKey ? categoryOf(p) : { id: '', name: '' }])));
  const lockedCat = selectedIds.map((id) => selectedCats[id]).find((c) => c?.id) || null;
  const [error, setError] = useState('');

  // Đã chọn sẵn >= 2 sản phẩm từ thanh so sánh -> so sánh luôn, không bắt bấm thêm
  useEffect(() => {
    if (selectedIds.length >= 2) handleCompare();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Giữ thanh so sánh nổi khớp với lựa chọn trên trang này
  useEffect(() => {
    const current = getCompare();
    const ids = current.map((p) => p._id);
    if (ids.join() === selectedIds.join()) return;
    ids.filter((id) => !selectedIds.includes(id)).forEach(removeCompare);
    selectedIds
      .filter((id) => !ids.includes(id))
      .forEach((id) => {
        const p = allProducts.find((x) => x._id === id);
        if (p) toggleCompare(p);
      });
  }, [selectedIds]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let ignore = false;
    const timer = setTimeout(() => {
      productService
        .getProducts({ keyword, limit: 48, ...(lockedCat ? { categoryId: lockedCat.catId || lockedCat.id.split('|')[0] } : {}) }) // chỉ gợi ý cùng danh mục
        // phụ kiện: chỉ giữ sản phẩm cùng loại với sản phẩm đã chọn (balo -> balo)
        .then((res) => !ignore && setAllProducts(lockedCat ? res.data.filter((p) => categoryOf(p).id === lockedCat.id) : res.data))
        .catch(() => !ignore && setError('Không tải được danh sách sản phẩm'));
    }, 300);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [keyword, lockedCat?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleSelect = (p) => {
    const removing = selectedIds.includes(p._id);
    if (!removing) {
      const cat = categoryOf(p);
      if (lockedCat && cat.id && cat.id !== lockedCat.id) {
        setError(`Chỉ có thể so sánh các sản phẩm cùng loại${lockedCat.name ? ` (${lockedCat.name})` : ''}`);
        return; // không thêm sản phẩm khác danh mục / khác loại phụ kiện
      }
      if (selectedIds.length >= 4) { setError('Chỉ so sánh tối đa 4 sản phẩm'); return; }
      setSelectedCats((prev) => ({ ...prev, [p._id]: cat }));
      setSelectedNames((prev) => ({ ...prev, [p._id]: p.title }));
    }
    setError('');
    setSelectedIds((prev) => (removing ? prev.filter((x) => x !== p._id) : [...prev, p._id]));
  };

  const handleCompare = async () => {
    setError('');
    try {
      // Cột theo đúng thứ tự khách chọn (API trả theo thứ tự trong cơ sở dữ liệu)
      const result = await productService.compare(selectedIds);
      setCompareResult(selectedIds.map((id) => result.find((p) => p._id === id)).filter(Boolean));
    } catch (err) {
      setError(err.response?.data?.message || 'Không so sánh được, vui lòng thử lại');
    }
  };

  const compareGroups = buildCompareGroups(compareResult);

  return (
    <Container fluid="xl" style={{ maxWidth: '72rem' }} className="py-4">
      <h1 className="fs-3 fw-bold mb-4">So sánh sản phẩm</h1>
      <p className="small text-muted mb-3">Chọn tối đa 4 sản phẩm để so sánh song song thông số kỹ thuật</p>

      <Form.Control
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        placeholder="Tìm sản phẩm để thêm vào so sánh..."
        className="mb-2"
        style={{ maxWidth: '24rem' }}
      />
      {lockedCat?.name && <div className="small text-muted mb-1">Đang so sánh: <b>{lockedCat.name}</b></div>}
      {selectedIds.length > 0 && (
        <div className="small mb-3">
          Đã chọn:{' '}
          {selectedIds.map((id) => (
            <Button key={id} size="sm" variant="outline-primary" className="me-1 mb-1 py-0" onClick={() => toggleSelect({ _id: id })}>
              {selectedNames[id]} ✕
            </Button>
          ))}
        </div>
      )}
      <Row className="g-3 mb-4">
        {allProducts.map((p) => (
          <Col key={p._id} xs={6} md={3}>
            <Form.Check
              type="checkbox"
              id={`compare-${p._id}`}
              className={`border rounded p-2 small ${selectedIds.includes(p._id) ? 'border-primary bg-primary bg-opacity-10' : ''}`}
              label={p.title}
              checked={selectedIds.includes(p._id)}
              onChange={() => toggleSelect(p)}
            />
          </Col>
        ))}
      </Row>

      <Button variant="primary" disabled={selectedIds.length < 2} className="mb-4" onClick={handleCompare}>
        So sánh ({selectedIds.length})
      </Button>
      {error && <div className="alert alert-warning small py-2">{error}</div>}

      {compareResult.length > 0 && (
        <div className="table-responsive">
          <Table bordered className="small align-middle">
            <thead>
              <tr>
                <th className="bg-light text-start">Thông số</th>
                {compareResult.map((p) => (
                  <th key={p._id} className="bg-light text-center">
                    <ProductImage src={p.featuredImage} alt={p.title} size={160} className="mx-auto mb-1 rounded" style={{ width: '5rem' }} />
                    {p.title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="fw-medium">Giá</td>
                {compareResult.map((p) => (
                  <td key={p._id} className="text-center text-primary fw-bold">
                    {formatVND(p.effectivePrice ?? (p.salePrice || p.price))}
                  </td>
                ))}
              </tr>
              {compareGroups.map((g) => (
                <Fragment key={g.group}>
                  <tr>
                    <td
                      colSpan={compareResult.length + 1}
                      className="bg-light fw-bold text-uppercase"
                      style={{ fontSize: '0.8rem', letterSpacing: '0.03em' }}
                    >
                      {g.group}
                    </td>
                  </tr>
                  {g.keys.map((key) => {
                    const best = getBestSpecValue(compareResult, key);
                    return (
                      <tr key={key}>
                        <td className="fw-medium">{key}</td>
                        {compareResult.map((p) => {
                          const isBest = best !== null && p.specNumbers?.[key] === best;
                          return (
                            <td key={p._id} className={`text-center ${isBest ? 'text-success fw-bold' : ''}`}>
                              {p.specifications?.[key] || '-'}
                              {isBest && ' ✓'}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </Fragment>
              ))}
            </tbody>
          </Table>
        </div>
      )}
    </Container>
  );
}
