import { useEffect, useState } from 'react';
import { Button, Card, Col, Form, Row, Table, Alert, Spinner, Badge } from 'react-bootstrap';
import api from '../../services/api';
import { productService } from '../../services/productService';
import { placeholderImage } from '../../utils/placeholderImage';
import AdminThumb from '../../components/admin/AdminThumb';
import { uploadService } from '../../services/uploadService';
import { useSettings } from '../../store/SettingsContext';
import AdminPagination from '../../components/admin/AdminPagination';
import AdminSearchBar from '../../components/admin/AdminSearchBar';
import useListQuery from '../../hooks/useListQuery';
import useAdminList from '../../hooks/useAdminList';
import SpecificationsEditor from '../../components/admin/SpecificationsEditor';
import VariantsEditor, { newVariant } from '../../components/admin/VariantsEditor';
import ProductUrlImport from '../../components/admin/ProductUrlImport';
import DeleteProductModal from '../../components/admin/DeleteProductModal';
import { useAuth } from '../../store/AuthContext';
import { Trash } from 'react-bootstrap-icons';
import AuditStamp from '../../components/admin/AuditStamp';
import ConfigPriceWarning from '../../components/admin/ConfigPriceWarning'; // cảnh báo giá ngược cấu hình (KAN-45)

function formatVND(value) {
  return value?.toLocaleString('vi-VN') + 'đ';
}

const emptyForm = {
  vatRate: 10,
  warrantyMonths: 12,
  warrantyStartFrom: 'purchase',
  warrantyProvider: 'store',
  title: '',
  brandId: '',
  categoryId: '',
  variants: [newVariant()],
  description: '',
  imageURLs: [placeholderImage(400, 400, 'San pham')],
  coverIndex: 0,
  specifications: {}
};

// Bỏ các thông số để trống trước khi lưu - tránh lưu hàng loạt khóa rỗng từ các ô mẫu chưa điền.
function cleanSpecs(specs) {
  return Object.fromEntries(
    Object.entries(specs || {})
      .map(([key, value]) => [key.trim(), String(value ?? '').trim()])
      .filter(([key, value]) => key && value)
  );
}

export default function AdminProductsPage() {
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [priceCheckKey, setPriceCheckKey] = useState(0); // đổi -> ConfigPriceWarning kiểm tra lại (KAN-45)
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const { settings } = useSettings();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [deleting, setDeleting] = useState(null); // sản phẩm đang mở hộp thoại xóa vĩnh viễn
  const maxImages = settings.maxImagesPerProduct || 10;
  const pageSize = settings.productsPerPage || 20;
  const query = useListQuery(['categoryId', 'brandId', 'isActive']);
  // API sản phẩm dùng tham số "keyword" cho từ khóa tìm kiếm
  const { q, ...productFilters } = query.apiParams;
  const { data: products, total, totalPages, loading, reload: loadProducts } = useAdminList(productService.getProducts, {
    ...productFilters,
    ...(q ? { keyword: q } : {}),
    limit: pageSize,
    includeInactive: true
  });
  const page = query.values.page;
  const setPage = query.setPage;
  const filters = [
    { key: 'categoryId', label: 'Danh mục', options: categories.map((c) => ({ value: c._id, label: c.name })) },
    { key: 'brandId', label: 'Thương hiệu', options: brands.map((b) => ({ value: b._id, label: b.name })) },
    { key: 'isActive', label: 'Trạng thái', options: [{ value: 'true', label: 'Đang bán' }, { value: 'false', label: 'Ngừng bán' }] }
  ];

  useEffect(() => {
    productService.getCategories().then(setCategories);
    productService.getBrands().then(setBrands);
  }, []);

  // Đổi danh mục: bỏ các thông số thuộc mẫu của danh mục CŨ mà mẫu danh mục MỚI không có (VD: "Camera
  // sau" khi đổi điện thoại -> màn hình). Nếu giữ lại, chúng bị lưu lẫn vào "Thông số khác" của danh
  // mục mới. Thông số tự thêm (ngoài mọi mẫu) vẫn được giữ nguyên.
  const templateKeysOf = (catId) =>
    new Set((categories.find((c) => c._id === catId)?.specTemplate || []).flatMap((g) => g.fields.map((f) => f.key)));
  const changeCategory = (newCategoryId) => {
    setForm((prev) => {
      const oldKeys = templateKeysOf(prev.categoryId);
      const newKeys = templateKeysOf(newCategoryId);
      const specifications = Object.fromEntries(
        Object.entries(prev.specifications || {}).filter(([key]) => newKeys.has(key) || !oldKeys.has(key))
      );
      return { ...prev, categoryId: newCategoryId, specifications };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanUrls = form.imageURLs.map((u) => u.trim()).filter(Boolean);
    if (cleanUrls.length === 0) {
      alert('Cần ít nhất 1 hình ảnh sản phẩm');
      return;
    }
    const coverIdx = Math.min(form.coverIndex, cleanUrls.length - 1);
    // salePrice '' = không khuyến mãi (undefined); nhưng số 0 (hàng miễn phí) phải giữ là 0 - kiểm tra
    // chuỗi rỗng tường minh thay vì dùng toán tử || (0 là falsy).
    const variants = form.variants.map((v) => ({
      ...(v._id ? { _id: v._id } : {}), // giữ _id cũ -> không mất liên kết tồn kho/giỏ hàng/đơn hàng
      color: v.color.trim(),
      colorHex: v.colorHex,
      storage: v.storage.trim(),
      price: Number(v.price),
      salePrice: v.salePrice === '' || v.salePrice == null ? undefined : Number(v.salePrice),
      image: v.image.trim(),
      isActive: v.isActive
    }));
    const invalid = variants.find((v) => !v.color || !(v.price >= 0) || (v.salePrice != null && v.salePrice > v.price));
    if (invalid) {
      alert('Mỗi phiên bản cần có tên màu và giá gốc hợp lệ; giá khuyến mãi không được lớn hơn giá gốc');
      return;
    }
    if (!variants.some((v) => v.isActive)) {
      alert('Cần ít nhất 1 phiên bản đang bán');
      return;
    }
    const payload = {
      vatRate: Number(form.vatRate),
      warrantyMonths: Number(form.warrantyMonths),
      warrantyStartFrom: form.warrantyStartFrom,
      warrantyProvider: form.warrantyProvider,
      title: form.title,
      brandId: form.brandId,
      categoryId: form.categoryId,
      variants,
      description: form.description,
      featuredImage: cleanUrls[coverIdx],
      imageURLs: cleanUrls,
      specifications: cleanSpecs(form.specifications)
    };
    try {
      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
      } else {
        await api.post('/products', payload);
      }
      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      loadProducts();
      setPriceCheckKey((k) => k + 1); // kiểm tra lại giá theo cấu hình sau khi lưu (KAN-45)
    } catch (err) {
      alert(err.response?.data?.message || 'Lưu sản phẩm thất bại');
    }
  };

  const handleEdit = (p) => {
    const urls = p.imageURLs?.length ? p.imageURLs : [p.featuredImage].filter(Boolean);
    const coverIdx = urls.findIndex((u) => u === p.featuredImage);
    setForm({
      title: p.title,
      vatRate:p.vatRate ?? 10,
      warrantyMonths: p.warrantyMonths ?? 12,
      warrantyStartFrom: p.warrantyStartFrom || 'purchase',
      warrantyProvider: p.warrantyProvider || 'store',
      brandId: p.brandId?._id || p.brandId || '',
      categoryId: p.categoryId?._id || p.categoryId || '',
      variants: (p.variants || []).map((v) => ({
        _id: v._id,
        color: v.color,
        colorHex: v.colorHex || '#1f2937',
        storage: v.storage || '',
        price: v.price,
        salePrice: v.salePrice ?? '', // ?? thay vì || - salePrice=0 (hàng miễn phí) không hiện trống
        image: v.image || '',
        isActive: v.isActive !== false
      })),
      description: p.description || '',
      imageURLs: urls.length ? urls : [placeholderImage(400, 400, 'San pham')],
      coverIndex: coverIdx === -1 ? 0 : coverIdx,
      specifications: { ...(p.specifications || {}) }
    });
    setEditingId(p._id);
    setShowForm(true);
  };

  const updateImageUrl = (idx, value) => {
    const next = [...form.imageURLs];
    next[idx] = value;
    setForm({ ...form, imageURLs: next });
  };

  const addImageUrl = () => {
    if (form.imageURLs.length >= maxImages) return;
    setForm({ ...form, imageURLs: [...form.imageURLs, ''] });
  };

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = ''; // cho phép chọn lại đúng file đó ở lần sau
    if (!files.length) return;
    const remainingSlots = maxImages - form.imageURLs.length;
    if (remainingSlots <= 0) {
      alert(`Sản phẩm chỉ được tối đa ${maxImages} ảnh (cấu hình tại Admin > Cấu hình hệ thống)`);
      return;
    }
    const filesToUpload = files.slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      alert(`Chỉ còn ${remainingSlots} chỗ trống, ${files.length - remainingSlots} ảnh cuối sẽ không được tải lên`);
    }
    setUploading(true);
    try {
      // Tải lên máy chủ (Cloudinary nếu đã cấu hình) và chỉ lưu ĐƯỜNG LINK vào sản phẩm - trước đây ảnh
      // được nhúng thẳng dạng base64 vào document sản phẩm, làm dữ liệu phình to và tải trang chậm.
      const urls = [];
      for (let i = 0; i < filesToUpload.length; i += 5) urls.push(...(await uploadService.uploadImages(filesToUpload.slice(i, i + 5))));
      setForm((prev) => ({ ...prev, imageURLs: [...prev.imageURLs.filter((u) => u.trim()), ...urls] }));
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Tải ảnh lên thất bại');
    } finally {
      setUploading(false);
    }
  };

  const removeImageUrl = (idx) => {
    const next = form.imageURLs.filter((_, i) => i !== idx);
    setForm({
      ...form,
      imageURLs: next.length ? next : [''],
      coverIndex: form.coverIndex >= next.length ? 0 : form.coverIndex
    });
  };

  const handleDelete = async (id) => {
    if (!confirm('Ẩn sản phẩm này khỏi cửa hàng? (Có thể khôi phục lại bất cứ lúc nào)')) return;
    try {
      await api.delete(`/products/${id}`);
    } catch (err) {
      alert(err.response?.data?.message || 'Không xóa được sản phẩm');
    }
    loadProducts();
  };

  const handleRestore = async (id) => {
    try {
      await api.put(`/products/${id}`, { isActive: true });
    } catch (err) {
      alert(err.response?.data?.message || 'Không khôi phục được sản phẩm');
    }
    loadProducts();
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="fs-4 fw-bold mb-0">Quản lý sản phẩm</h1>
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setForm({ ...emptyForm, vatRate:settings.vatRate ?? 10 });
            setEditingId(null);
            setShowForm(!showForm);
          }}
        >
          {showForm ? 'Đóng form' : '+ Thêm sản phẩm'}
        </Button>
      </div>
      <ConfigPriceWarning refreshKey={priceCheckKey} />

      {showForm && (
        <Card className="shadow-sm mb-4">
          <Card.Body>
            <Form onSubmit={handleSubmit}>
              <Row className="g-3">
                {!editingId && (
                  <Col xs={12}>
                    <ProductUrlImport
                      onImported={(d) =>
                        setForm((prev) => ({
                          ...prev,
                          title: d.title || prev.title,
                          brandId: d.brandId || prev.brandId,
                          categoryId: d.categoryId || prev.categoryId,
                          description: d.description || prev.description,
                          // Ảnh đã được tải về kho ảnh của website; không có ảnh nào thì giữ ảnh đang có
                          imageURLs: d.imageURLs?.length ? d.imageURLs : prev.imageURLs,
                          coverIndex: 0,
                          specifications: d.specifications || prev.specifications,
                          variants: d.variants?.length
                            ? d.variants.map((v) => ({
                                ...newVariant(),
                                color: v.color,
                                colorHex: v.colorHex,
                                storage: v.storage || '',
                                price: v.price === '' || v.price == null ? '' : String(v.price),
                                salePrice: v.salePrice === '' || v.salePrice == null ? '' : String(v.salePrice)
                              }))
                            : prev.variants
                        }))
                      }
                    />
                  </Col>
                )}
                <Col md={6}>
                  <Form.Control
                    required
                    placeholder="Tên sản phẩm"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </Col>
                <Col md={6}>
                  <Form.Select
                    required
                    value={form.brandId}
                    onChange={(e) => setForm({ ...form, brandId: e.target.value })}
                  >
                    <option value="">-- Chọn thương hiệu --</option>
                    {brands.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.name}
                      </option>
                    ))}
                  </Form.Select>
                </Col>
                <Col md={6}>
                  <Form.Select
                    required
                    value={form.categoryId}
                    onChange={(e) => changeCategory(e.target.value)}
                  >
                    <option value="">-- Chọn danh mục --</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </Form.Select>
                </Col>
                <Col xs={12}>
                  <VariantsEditor
                    value={form.variants}
                    onChange={(variants) => setForm((prev) => ({ ...prev, variants }))}
                  />
                </Col>
                <Col md={6}>
                  <Form.Label>Thuế VAT (%) *</Form.Label>
                  <Form.Control type="number" required min={0} max={100} step={0.01} value={form.vatRate} onChange={e=>setForm({ ...form,vatRate:e.target.value==='' ? '' : Number(e.target.value) })} />
                  <Form.Text>Áp dụng cho mọi phiên bản của sản phẩm. Giá bán đã gồm VAT; nhập 0 nếu thuế suất là 0%.</Form.Text>
                </Col>
                <Col md={6}>
                  <Form.Label>Bảo hành (tháng)</Form.Label>
                  <Form.Control type="number" min={0} max={120} required value={form.warrantyMonths} onChange={(e) => setForm({ ...form, warrantyMonths: e.target.value === '' ? '' : Number(e.target.value) })} />
                  <Form.Text>Mặc định 12 tháng; 0 = không bảo hành.</Form.Text>
                </Col>
                <Col md={6}>
                  <Form.Label>Tính bảo hành từ</Form.Label>
                  <Form.Select value={form.warrantyStartFrom} onChange={(e) => setForm({ ...form, warrantyStartFrom: e.target.value })}>
                    <option value="purchase">Ngày mua (giao hàng thành công)</option>
                    <option value="activation">Ngày khách kích hoạt (trong 30 ngày)</option>
                  </Form.Select>
                </Col>
                <Col md={6}>
                  <Form.Label>Đơn vị bảo hành</Form.Label>
                  <Form.Select value={form.warrantyProvider} onChange={(e) => setForm({ ...form, warrantyProvider: e.target.value })}>
                    <option value="store">Cửa hàng bảo hành</option>
                    <option value="manufacturer">Hãng quản lý bảo hành</option>
                  </Form.Select>
                  <Form.Text>Thông tin trung tâm hãng nhập ở Sổ bảo hành → Trung tâm bảo hành hãng.</Form.Text>
                </Col>
                <Col xs={12}>
                  <Form.Label className="small fw-medium mb-2">
                    Hình ảnh sản phẩm ({form.imageURLs.length}/{maxImages}) — chọn nút tròn để đặt ảnh đại diện
                  </Form.Label>
                  <div className="d-flex align-items-center gap-2 mb-2">
                    <Form.Control
                      type="file"
                      accept="image/*"
                      multiple
                      size="sm"
                      disabled={uploading || form.imageURLs.length >= maxImages}
                      onChange={handleFileUpload}
                      style={{ maxWidth: 280 }}
                    />
                    {uploading && <Spinner animation="border" size="sm" />}
                    <span className="text-muted small">
                      {form.imageURLs.length >= maxImages
                        ? `Đã đạt giới hạn ${maxImages} ảnh/sản phẩm`
                        : 'Tải ảnh từ máy tính, hoặc dán link ở các ô bên dưới'}
                    </span>
                  </div>
                  <div className="d-flex flex-column gap-2">
                    {form.imageURLs.map((url, idx) => (
                      <div key={idx} className="d-flex align-items-center gap-2">
                        <Form.Check
                          type="radio"
                          name="coverImage"
                          checked={form.coverIndex === idx}
                          onChange={() => setForm({ ...form, coverIndex: idx })}
                          title="Đặt làm ảnh đại diện"
                        />
                        {url && (
                          <img
                            src={url}
                            alt={`Ảnh ${idx + 1}`}
                            style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }}
                          />
                        )}
                        <Form.Control
                          size="sm"
                          placeholder={`Link ảnh ${idx + 1}`}
                          value={url}
                          onChange={(e) => updateImageUrl(idx, e.target.value)}
                        />
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => removeImageUrl(idx)}
                          disabled={form.imageURLs.length === 1}
                        >
                          ✕
                        </Button>
                      </div>
                    ))}
                  </div>
                  <Button
                    variant="outline-primary"
                    size="sm"
                    className="mt-2"
                    onClick={addImageUrl}
                    disabled={form.imageURLs.length >= maxImages}
                  >
                    + Thêm ảnh
                  </Button>
                </Col>
                <Col xs={12}>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    placeholder="Mô tả sản phẩm"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </Col>
                <Col xs={12}>
                  <SpecificationsEditor
                    template={categories.find((c) => c._id === form.categoryId)?.specTemplate}
                    value={form.specifications}
                    onChange={(specifications) => setForm((prev) => ({ ...prev, specifications }))}
                  />
                </Col>
                <Col xs={12}>
                  <Button type="submit" variant="success" size="sm">
                    {editingId ? 'Cập nhật sản phẩm' : 'Tạo sản phẩm'}
                  </Button>
                </Col>
              </Row>
            </Form>
          </Card.Body>
        </Card>
      )}

      <AdminSearchBar query={query} placeholder="Tên sản phẩm, thương hiệu, màu, dung lượng..." filters={filters} total={total} loading={loading} />
      <Card className="shadow-sm">
        <Table striped hover responsive className="mb-0">
          <thead>
            <tr className="text-muted">
              <th className="p-3">Sản phẩm</th>
              <th className="p-3">Thương hiệu</th>
              <th className="p-3">Giá</th>
              <th className="p-3">Đã bán</th>
              <th className="p-3">Trạng thái</th>
              <th className="p-3">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p._id}>
                <td className="p-3">
                  <div className="d-flex align-items-center gap-3">
                    <AdminThumb src={p.featuredImage || p.imageURLs?.[0]} alt={p.title} size={56} />
                    <div style={{ minWidth: 0 }}>
                      <div className="admin-list-title">{p.title}</div>
                      {p.categoryId?.name && <div className="small text-muted">{p.categoryId.name}</div>}
                    </div>
                  </div>
                <AuditStamp audit={p.audit} /></td>
                <td className="p-3">{p.brandId?.name}</td>
                <td className="p-3">{formatVND(p.effectivePrice ?? (p.salePrice || p.price))}</td>
                <td className="p-3">{p.soldCount}</td>
                <td className="p-3">
                  <Badge bg={p.isActive ? 'success' : 'secondary'}>{p.isActive ? 'Đang bán' : 'Đã ẩn'}</Badge>
                </td>
                <td className="p-3">
                  <div className="d-flex gap-2">
                  <Button variant="outline-primary" size="sm" onClick={() => handleEdit(p)}>
                    Sửa
                  </Button>
                  {/* Ẩn sản phẩm: API chỉ cho admin (authorize('admin')) -> nhân viên không thấy nút */}
                  {p.isActive
                    ? isAdmin && (
                        <Button variant="outline-danger" size="sm" onClick={() => handleDelete(p._id)}>
                          Ẩn
                        </Button>
                      )
                    : (
                      <Button variant="outline-success" size="sm" onClick={() => handleRestore(p._id)}>
                        Khôi phục
                      </Button>
                    )}
                  {isAdmin && (
                    <Button variant="outline-danger" size="sm" title="Xóa vĩnh viễn" aria-label={`Xóa vĩnh viễn ${p.title}`} onClick={() => setDeleting(p)}>
                      <Trash />
                    </Button>
                  )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
        <Card.Body className="pt-0">
          <AdminPagination page={page} totalPages={totalPages} total={total} onChange={setPage} />
        </Card.Body>
      </Card>

      {deleting && (
        <DeleteProductModal
          product={deleting}
          onHide={() => setDeleting(null)}
          onDeleted={() => {
            setDeleting(null);
            loadProducts();
          }}
          onHideProduct={async () => {
            const id = deleting._id;
            setDeleting(null);
            try {
              await api.delete(`/products/${id}`);
            } catch (err) {
              alert(err.response?.data?.message || 'Không ẩn được sản phẩm');
            }
            loadProducts();
          }}
        />
      )}

      <Alert variant="warning" className="mt-4 small">
        💡 Tồn kho được quản lý riêng theo từng cửa hàng (mô hình multi-store). Vào mục
        <strong> "Quản lý tồn kho theo cửa hàng"</strong> để thiết lập số lượng cho từng chi nhánh sau khi tạo sản phẩm.
      </Alert>
    </div>
  );
}
