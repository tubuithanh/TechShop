// KAN-62: thông số iPad, MacBook, iPhone (và mọi điện thoại / máy tính bảng / laptop) khớp với tên sản phẩm
const { deviceSpecsFor } = require('../seed/deviceSpecs');
const { generateProducts } = require('../seed/generateProducts');

test('KAN-62a: đúng 3 ví dụ trong báo lỗi', () => {
  expect(deviceSpecsFor('may-tinh-bang', 'iPad Air M2 128GB Wifi')).toMatchObject({ 'Chip xử lý': 'Apple M2', 'Màn hình': '11 inch Liquid Retina' });
  expect(deviceSpecsFor('laptop', 'MacBook Pro 16 M3 Pro 16GB/512GB SSD')['Chip xử lý']).toMatch(/^Apple M3 Pro/);
  expect(deviceSpecsFor('dien-thoai', 'iPhone 15 Pro 128GB')).toMatchObject({ 'Mạng di động': '5G', 'Kháng nước': 'IP68', 'Chip xử lý': 'Apple A17 Pro' });
  expect(deviceSpecsFor('dien-thoai', 'iPhone 15 Pro 128GB')['Màn hình']).toMatch(/^6\.1 inch/);
  expect(deviceSpecsFor('dien-thoai', 'iPhone 15 128GB')['Chip xử lý']).toBe('Apple A16 Bionic'); // không lẫn với "iPhone 15 Pro"
});

test('KAN-62b: mọi sản phẩm sinh ra có thông số chính khớp tên (chip M trong tên, hãng chip, mạng 5G trong tên)', () => {
  const any = new Proxy({}, { get: () => 'x' });
  const all = generateProducts({ categoryIdBySlug: any, brandIdByName: any, categoryLabelBySlug: any });
  const devices = all.filter((p) => ['dien-thoai', 'may-tinh-bang', 'laptop'].includes(p._categorySlug));
  expect(devices.length).toBeGreaterThan(50);
  const problems = [];
  for (const p of devices) {
    const s = p.specifications;
    if (!deviceSpecsFor(p._categorySlug, p.title)) problems.push(`${p.title}: không có trong bảng thông số`);
    const m = p.title.match(/\b(M[1-4](?: Pro| Max)?)\b/); // chip Apple ghi trong tên
    if (m && !String(s['Chip xử lý']).includes(`Apple ${m[1]}`)) problems.push(`${p.title}: chip ${s['Chip xử lý']}`);
    if (p._brandName === 'Apple' && !/^Apple /.test(s['Chip xử lý'])) problems.push(`${p.title}: máy Apple dùng chip ${s['Chip xử lý']}`);
    if (p._brandName !== 'Apple' && /^Apple /.test(s['Chip xử lý'])) problems.push(`${p.title}: máy ${p._brandName} dùng chip Apple`);
    if (/\b5G\b/.test(p.title) && p._categorySlug === 'dien-thoai' && s['Mạng di động'] !== '5G') problems.push(`${p.title}: mạng ${s['Mạng di động']}`);
    if (/^iPhone 1[45]/.test(p.title) && (s['Mạng di động'] !== '5G' || s['Kháng nước'] === 'Không hỗ trợ')) problems.push(`${p.title}: ${s['Mạng di động']} / ${s['Kháng nước']}`);
  }
  expect(problems).toEqual([]);
});
