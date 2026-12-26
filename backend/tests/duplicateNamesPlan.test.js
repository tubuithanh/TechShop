// KAN-36 (kiểm thử lại): dữ liệu mẫu cũ 1.000 sản phẩm có hàng trăm bản trùng tên -> kế hoạch xử lý tổng quát
const { planDuplicateFixes, countDuplicates, withBrand } = require('../utils/duplicateNames');

const p = (id, title, brand, extra = {}) => ({ _id: id, title, brand, isActive: true, orders: 0, reviews: 0, soldCount: 0, ...extra });

test('KAN-36a: bản trùng cùng tên + cùng hãng -> giữ bản có đơn/đánh giá nhiều nhất, ngừng bán các bản còn lại', () => {
  const list = [
    p('1', 'iPhone 15 128GB', 'Apple', { soldCount: 10 }),
    p('2', 'iPhone 15 128GB', 'Apple', { orders: 3 }), // có đơn hàng -> được giữ
    p('3', ' iphone 15  128GB ', 'Apple', { reviews: 5 }),
    p('4', 'Galaxy S24', 'Samsung'),
  ];
  const { renames, deactivate } = planDuplicateFixes(list);
  expect(renames).toEqual([]);
  expect(deactivate.map((d) => d._id).sort()).toEqual(['1', '3']);
  expect(deactivate.every((d) => d.keptId === '2')).toBe(true);
});

test('KAN-36b: cùng tên nhưng khác hãng -> thêm tên hãng, không ngừng bán', () => {
  const { renames, deactivate } = planDuplicateFixes([p('a', 'Sạc dự phòng 20000mAh', 'Baseus'), p('b', 'Sạc dự phòng 20000mAh', 'Xiaomi')]);
  expect(deactivate).toEqual([]);
  expect(renames.map((r) => r.to).sort()).toEqual(['Sạc dự phòng Baseus 20000mAh', 'Sạc dự phòng Xiaomi 20000mAh']);
});

test('KAN-36c: sau khi áp dụng kế hoạch, không còn sản phẩm đang bán trùng tên (mô phỏng 1.000 sản phẩm)', () => {
  const models = [['Balo laptop', 'ASUS'], ['Chuột M331', 'Logitech'], ['Sạc dự phòng 20000mAh', 'Baseus'], ['Sạc dự phòng 20000mAh', 'Xiaomi'], ['Laptop X 16GB/512GB SSD', 'Dell']];
  const list = Array.from({ length: 1000 }, (_, i) => { const [t, b] = models[i % models.length]; return p(String(i), t, b, { soldCount: i }); });
  expect(countDuplicates(list).items).toBe(1000);
  const { renames, deactivate } = planDuplicateFixes(list);
  const off = new Set(deactivate.map((d) => d._id));
  const name = new Map(renames.map((r) => [r._id, r.to]));
  const after = list.filter((x) => !off.has(x._id)).map((x) => ({ ...x, title: name.get(x._id) || x.title }));
  expect(after).toHaveLength(models.length); // mỗi mẫu máy còn đúng 1 sản phẩm
  expect(countDuplicates(after).items).toBe(0);
});

test('KAN-36d: withBrand không lặp tên hãng đã có trong tên', () => {
  expect(withBrand('Sạc dự phòng Xiaomi 20000mAh', 'Xiaomi')).toBe('Sạc dự phòng Xiaomi 20000mAh');
  expect(withBrand('Balo laptop', 'ASUS')).toBe('Balo laptop ASUS');
});
