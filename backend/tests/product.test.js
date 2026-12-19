require('./setup');
const request = require('supertest');
const app = require('../app');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Store = require('../models/Store');
const StoreInventory = require('../models/StoreInventory');
const { registerUser } = require('./helpers');

async function seedProduct(stock = 10) {
  const category = await Category.create({ name: 'Điện thoại', slug: 'dien-thoai' });
  const product = await Product.create({
    title: 'Sản phẩm test',
    slug: 'san-pham-test',
    categoryId: category._id,
    price: 1000000,
    variants: [
      { color: 'Đen', storage: '128GB', price: 1000000 },
      { color: 'Đen', storage: '256GB', price: 1200000, salePrice: 1100000 }
    ]
  });
  const store = await Store.create({ name: 'Cửa hàng test' });
  const variant = product.variants[0];
  await StoreInventory.create({ storeId: store._id, productId: product._id, variantId: variant._id, stock });
  return { category, product, store, variant };
}

describe('Product API', () => {
  test('TC-08: Lấy danh sách sản phẩm trả về mảng rỗng khi chưa có dữ liệu', async () => {
    const res = await request(app).get('/api/products');
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBe(0);
  });

  test('TC-09: Lấy danh sách sản phẩm sau khi seed dữ liệu', async () => {
    await seedProduct();
    const res = await request(app).get('/api/products');
    expect(res.statusCode).toBe(200);
    expect(res.body.data.length).toBe(1);
  });

  test('TC-10: Lấy chi tiết sản phẩm theo slug', async () => {
    const { product, variant } = await seedProduct();
    const res = await request(app).get(`/api/products/${product.slug}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.title).toBe('Sản phẩm test');
  });

  test('TS_022 (KAN-29): limit âm/0/không phải số -> dùng mặc định 12, không ép thành 1', async () => {
    const category = await Category.create({ name: 'Phụ kiện', slug: 'phu-kien' });
    const store = await Store.create({ name: 'Cửa hàng limit' });
    for (let i = 0; i < 15; i++) {
      const p = await Product.create({
        title: `SP limit ${i}`, slug: `sp-limit-${i}`, categoryId: category._id, price: 100000,
        variants: [{ color: 'Đen', storage: '64GB', price: 100000 }]
      });
      await StoreInventory.create({ storeId: store._id, productId: p._id, variantId: p.variants[0]._id, stock: 5 });
    }
    expect((await request(app).get('/api/products')).body.data).toHaveLength(12);
    for (const bad of ['-5', '0', 'abc']) {
      const res = await request(app).get(`/api/products?limit=${bad}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.data).toHaveLength(12);
    }
    expect((await request(app).get('/api/products?limit=3')).body.data).toHaveLength(3); // limit hợp lệ vẫn dùng như cũ
  });

  test('TS_056 (KAN-31): Thêm sản phẩm thiếu tên / giá âm trả thông báo tiếng Việt, không lộ tên trường', async () => {
    const Admin = require('../models/Admin');
    const category = await Category.create({ name: 'Điện thoại', slug: 'dien-thoai' });
    await Admin.create({ name: 'Admin', email: 'admin-056@example.com', password: 'admin123', role: 'admin' });
    const token = (await request(app).post('/api/auth/login').send({ email: 'admin-056@example.com', password: 'admin123' })).body.accessToken;
    const create = (body) => request(app).post('/api/products').set('Authorization', `Bearer ${token}`)
      .send({ title: 'Máy thử 056', categoryId: category._id, variants: [{ color: 'Đen', price: 1000000 }], ...body });

    const noTitle = await create({ title: '' });
    expect(noTitle.statusCode).toBe(400);
    expect(noTitle.body.message).toBe('Vui lòng nhập tên sản phẩm');
    const negPrice = await create({ variants: [{ color: 'Đen', price: -1 }] });
    expect(negPrice.statusCode).toBe(400);
    expect(negPrice.body.message).toBe('Phiên bản 1: Giá bán phải lớn hơn hoặc bằng 0');
    for (const r of [noTitle, negPrice]) expect(r.body.message).not.toMatch(/validation failed|Path|title|variants/);
    expect((await create({})).statusCode).toBe(201); // dữ liệu hợp lệ vẫn tạo được
  });

  test('TC-11: Trả về 404 khi sản phẩm không tồn tại', async () => {
    const res = await request(app).get('/api/products/khong-ton-tai');
    expect(res.statusCode).toBe(404);
  });

  test('TC-12: Không cho phép tạo sản phẩm khi chưa đăng nhập (401)', async () => {
    const res = await request(app).post('/api/products').send({ title: 'Test' });
    expect(res.statusCode).toBe(401);
  });
});

describe('Cart API (yêu cầu đăng nhập)', () => {
  async function getAuthToken() {
    const res = await registerUser({ email: 'carttest@example.com' });
    return res.body.accessToken;
  }

  test('TC-13: Thêm sản phẩm vào giỏ hàng thành công', async () => {
    const { product, variant } = await seedProduct();
    const token = await getAuthToken();

    const res = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ productId: product._id, variantId: variant._id, quantity: 2 });

    expect(res.statusCode).toBe(201);
    expect(res.body.data.items.length).toBe(1);
    expect(res.body.data.items[0].quantity).toBe(2);
  });

  test('TC-14: Không cho thêm vào giỏ hàng khi vượt quá tồn kho', async () => {
    const { product, variant } = await seedProduct(10); // stock = 10
    const token = await getAuthToken();

    const res = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ productId: product._id, variantId: variant._id, quantity: 999 });

    expect(res.statusCode).toBe(400);
  });

  test('TC-15: Cập nhật số lượng = 0 sẽ xóa sản phẩm khỏi giỏ hàng', async () => {
    const { product, variant } = await seedProduct();
    const token = await getAuthToken();

    const addRes = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ productId: product._id, variantId: variant._id, quantity: 1 });
    const itemId = addRes.body.data.items[0]._id;

    const updateRes = await request(app)
      .put(`/api/cart/items/${itemId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ quantity: 0 });

    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.data.items.length).toBe(0);
  });
});

describe('Phiên bản sản phẩm (màu/dung lượng)', () => {
  async function getAuthToken() {
    const res = await registerUser({ email: `variant${Date.now()}@example.com` });
    return res.body.accessToken;
  }

  test('TC-16: Giá cấp sản phẩm = phiên bản đang bán rẻ nhất', async () => {
    const { product } = await seedProduct();
    expect(product.effectivePrice).toBe(1000000);
    product.variants[0].isActive = false;
    await product.save();
    expect(product.effectivePrice).toBe(1100000); // chỉ còn phiên bản 256GB đang bán (giá KM 1.100.000)
  });

  test('TC-17: Không cho thêm vào giỏ khi không chọn phiên bản', async () => {
    const { product } = await seedProduct();
    const token = await getAuthToken();
    const res = await request(app).post('/api/cart/items').set('Authorization', `Bearer ${token}`).send({ productId: product._id, quantity: 1 });
    expect(res.statusCode).toBe(400);
  });

  test('TC-18: Tồn kho tính riêng theo phiên bản (phiên bản không có hàng -> 400)', async () => {
    const { product } = await seedProduct(10); // chỉ phiên bản 128GB có tồn kho
    const token = await getAuthToken();
    const res = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ productId: product._id, variantId: product.variants[1]._id, quantity: 1 });
    expect(res.statusCode).toBe(400);
  });

  test('TC-19: Không cho tạo 2 phiên bản trùng màu + dung lượng', async () => {
    const category = await Category.create({ name: 'Laptop', slug: 'laptop' });
    await expect(
      Product.create({ title: 'X', slug: 'x', categoryId: category._id, price: 1, variants: [{ color: 'Đen', price: 1 }, { color: 'đen', price: 2 }] })
    ).rejects.toThrow(/trùng/);
  });

  test('TC-20: Không cho tạo sản phẩm không có phiên bản', async () => {
    await expect(Product.create({ title: 'Y', slug: 'y', price: 1 })).rejects.toThrow(/ít nhất 1 phiên bản/);
  });
});
