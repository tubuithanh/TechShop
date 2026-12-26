// KAN-62: thông số CHÍNH theo từng mẫu máy (điện thoại, máy tính bảng, laptop).
// Trước đây dữ liệu mẫu bốc ngẫu nhiên theo danh mục -> "iPad Air M2" ghi chip Snapdragon 870, "MacBook Pro 16 M3 Pro" ghi
// Apple M2, "iPhone 15 Pro" ghi 4G / không kháng nước. Bảng này ghi đè các thông số dễ sai; thông số phụ vẫn theo mẫu danh mục.
// Dùng ở seed/generateProducts.js (dữ liệu mới) và seed/fixKanData.js (sửa dữ liệu đã có).

// Điện thoại: [chip, RAM, màn hình, camera sau, camera trước, pin, sạc, kháng nước, mạng]
const PHONES = {
  'iPhone 15 Pro Max': ['Apple A17 Pro', '8GB', '6.7 inch Super Retina XDR OLED 120Hz', '48MP chính + 12MP góc rộng + 12MP tele 5x', '12MP', '4422 mAh', '27W', 'IP68', '5G'],
  'iPhone 15 Pro': ['Apple A17 Pro', '8GB', '6.1 inch Super Retina XDR OLED 120Hz', '48MP chính + 12MP góc rộng + 12MP tele 3x', '12MP', '3274 mAh', '27W', 'IP68', '5G'],
  'iPhone 15 Plus': ['Apple A16 Bionic', '6GB', '6.7 inch Super Retina XDR OLED', '48MP chính + 12MP góc rộng', '12MP', '4383 mAh', '20W', 'IP68', '5G'],
  'iPhone 15': ['Apple A16 Bionic', '6GB', '6.1 inch Super Retina XDR OLED', '48MP chính + 12MP góc rộng', '12MP', '3349 mAh', '20W', 'IP68', '5G'],
  'iPhone 14 Plus': ['Apple A15 Bionic', '6GB', '6.7 inch Super Retina XDR OLED', '12MP chính + 12MP góc rộng', '12MP', '4325 mAh', '20W', 'IP68', '5G'],
  'iPhone 14': ['Apple A15 Bionic', '6GB', '6.1 inch Super Retina XDR OLED', '12MP chính + 12MP góc rộng', '12MP', '3279 mAh', '20W', 'IP68', '5G'],
  'iPhone SE 2024': ['Apple A15 Bionic', '4GB', '4.7 inch Retina HD LCD', '12MP', '7MP', '2018 mAh', '20W', 'IP67', '5G'],
  'Galaxy S24 Ultra': ['Snapdragon 8 Gen 3 for Galaxy', '12GB', '6.8 inch Dynamic AMOLED 2X 120Hz', '200MP chính + 12MP góc rộng + 10MP tele 3x + 50MP tele 5x', '12MP', '5000 mAh', '45W', 'IP68', '5G'],
  'Galaxy S24+': ['Exynos 2400', '12GB', '6.7 inch Dynamic AMOLED 2X 120Hz', '50MP chính + 12MP góc rộng + 10MP tele 3x', '12MP', '4900 mAh', '45W', 'IP68', '5G'],
  'Galaxy S24': ['Exynos 2400', '8GB', '6.2 inch Dynamic AMOLED 2X 120Hz', '50MP chính + 12MP góc rộng + 10MP tele 3x', '12MP', '4000 mAh', '25W', 'IP68', '5G'],
  'Galaxy A55': ['Exynos 1480', '8GB', '6.6 inch Super AMOLED 120Hz', '50MP chính + 12MP góc rộng + 5MP macro', '32MP', '5000 mAh', '25W', 'IP67', '5G'],
  'Galaxy A35': ['Exynos 1380', '8GB', '6.6 inch Super AMOLED 120Hz', '50MP chính + 8MP góc rộng + 5MP macro', '13MP', '5000 mAh', '25W', 'IP67', '5G'],
  'Galaxy A15': ['MediaTek Helio G99', '8GB', '6.5 inch Super AMOLED 90Hz', '50MP chính + 5MP góc rộng + 2MP macro', '13MP', '5000 mAh', '25W', 'Không hỗ trợ', '4G'],
  'Galaxy Z Fold5': ['Snapdragon 8 Gen 2 for Galaxy', '12GB', 'Chính 7.6 inch, phụ 6.2 inch Dynamic AMOLED 2X', '50MP chính + 12MP góc rộng + 10MP tele 3x', '10MP + 4MP ẩn dưới màn', '4400 mAh', '25W', 'IPX8', '5G'],
  'Galaxy Z Flip5': ['Snapdragon 8 Gen 2 for Galaxy', '8GB', 'Chính 6.7 inch, phụ 3.4 inch Dynamic AMOLED 2X', '12MP chính + 12MP góc rộng', '10MP', '3700 mAh', '25W', 'IPX8', '5G'],
  'Redmi Note 13 Pro+': ['MediaTek Dimensity 7200-Ultra', '12GB', '6.67 inch AMOLED 120Hz', '200MP chính + 8MP góc rộng + 2MP macro', '16MP', '5000 mAh', '120W', 'IP68', '5G'],
  'Redmi Note 13 Pro': ['MediaTek Helio G99-Ultra', '8GB', '6.67 inch AMOLED 120Hz', '200MP chính + 8MP góc rộng + 2MP macro', '16MP', '5000 mAh', '67W', 'IP54', '4G'],
  'Redmi Note 13': ['Snapdragon 685', '6GB', '6.67 inch AMOLED 120Hz', '108MP chính + 8MP góc rộng + 2MP macro', '16MP', '5000 mAh', '33W', 'IP54', '4G'],
  'Redmi 13C': ['MediaTek Helio G85', '4GB', '6.74 inch IPS LCD 90Hz', '50MP chính + 2MP macro', '8MP', '5000 mAh', '18W', 'Không hỗ trợ', '4G'],
  'Xiaomi 14 Ultra': ['Snapdragon 8 Gen 3', '16GB', '6.73 inch LTPO AMOLED 120Hz', '50MP chính + 50MP góc rộng + 50MP tele 3.2x + 50MP tele 5x (Leica)', '32MP', '5000 mAh', '90W', 'IP68', '5G'],
  'Xiaomi 14': ['Snapdragon 8 Gen 3', '12GB', '6.36 inch LTPO AMOLED 120Hz', '50MP chính + 50MP góc rộng + 50MP tele (Leica)', '32MP', '4610 mAh', '90W', 'IP68', '5G'],
  'POCO X6 Pro': ['MediaTek Dimensity 8300-Ultra', '12GB', '6.67 inch AMOLED 120Hz', '64MP chính + 8MP góc rộng + 2MP macro', '16MP', '5000 mAh', '67W', 'IP54', '5G'],
  'POCO M6': ['MediaTek Helio G91-Ultra', '6GB', '6.79 inch IPS LCD 90Hz', '108MP chính + 2MP macro', '13MP', '5030 mAh', '33W', 'Không hỗ trợ', '4G'],
  'Reno11 5G': ['MediaTek Dimensity 7050', '8GB', '6.7 inch AMOLED 120Hz', '50MP chính + 32MP tele 2x + 8MP góc rộng', '32MP', '5000 mAh', '67W', 'IP65', '5G'],
  'Reno11 F': ['MediaTek Dimensity 7050', '8GB', '6.7 inch AMOLED 120Hz', '64MP chính + 8MP góc rộng + 2MP macro', '32MP', '5000 mAh', '67W', 'IP65', '5G'],
  A79: ['MediaTek Dimensity 6020', '8GB', '6.72 inch IPS LCD 90Hz', '50MP chính + 2MP xóa phông', '8MP', '5000 mAh', '33W', 'IP54', '5G'],
  A18: ['MediaTek Helio G85', '4GB', '6.67 inch IPS LCD 90Hz', '8MP chính + 2MP xóa phông', '5MP', '5100 mAh', '10W', 'IP54', '4G'],
  'Find X7': ['MediaTek Dimensity 9300', '16GB', '6.78 inch LTPO AMOLED 120Hz', '50MP chính + 50MP góc rộng + 64MP tele 3x', '32MP', '5000 mAh', '100W', 'IP65', '5G'],
  'Find N3 Flip': ['MediaTek Dimensity 9200', '12GB', 'Chính 6.8 inch, phụ 3.26 inch AMOLED', '50MP chính + 48MP góc rộng + 32MP tele 2x', '32MP', '4300 mAh', '44W', 'Không hỗ trợ', '5G'],
  V30: ['Snapdragon 7 Gen 3', '12GB', '6.78 inch AMOLED 120Hz', '50MP chính + 50MP góc rộng', '50MP', '5000 mAh', '80W', 'IP54', '5G'],
  V30e: ['Snapdragon 6 Gen 1', '8GB', '6.78 inch AMOLED 120Hz', '50MP chính + 8MP góc rộng', '50MP', '5500 mAh', '44W', 'IP64', '5G'],
  Y36: ['Snapdragon 680', '8GB', '6.64 inch IPS LCD 90Hz', '50MP chính + 2MP xóa phông', '16MP', '5000 mAh', '44W', 'IP54', '4G'],
  Y18: ['MediaTek Helio G85', '4GB', '6.56 inch IPS LCD 90Hz', '50MP chính + 2MP xóa phông', '8MP', '5000 mAh', '15W', 'IP54', '4G'],
  X100: ['MediaTek Dimensity 9300', '12GB', '6.78 inch LTPO AMOLED 120Hz', '50MP chính + 50MP góc rộng + 64MP tele 3x (Zeiss)', '32MP', '5000 mAh', '120W', 'IP68', '5G'],
  '12 Pro+': ['Snapdragon 7s Gen 2', '12GB', '6.7 inch AMOLED 120Hz', '50MP chính + 64MP tele 3x + 8MP góc rộng', '32MP', '5000 mAh', '67W', 'IP65', '5G'],
  '12 Pro': ['Snapdragon 6 Gen 1', '8GB', '6.7 inch AMOLED 120Hz', '50MP chính + 32MP tele 2x + 8MP góc rộng', '16MP', '5000 mAh', '67W', 'IP65', '5G'],
  C67: ['Snapdragon 685', '8GB', '6.72 inch IPS LCD 90Hz', '108MP chính + 2MP xóa phông', '8MP', '5000 mAh', '33W', 'IP54', '4G'],
  C55: ['MediaTek Helio G88', '6GB', '6.72 inch IPS LCD 90Hz', '64MP chính + 2MP xóa phông', '8MP', '5000 mAh', '33W', 'Không hỗ trợ', '4G'],
  '11x 5G': ['MediaTek Dimensity 6100+', '8GB', '6.72 inch IPS LCD 120Hz', '64MP chính + 2MP xóa phông', '8MP', '5000 mAh', '33W', 'IP54', '5G'],
  'G42 5G': ['Snapdragon 480+', '6GB', '6.56 inch IPS LCD 90Hz', '50MP chính + 2MP xóa phông + 2MP macro', '8MP', '5000 mAh', '20W', 'IP52', '5G'],
  C32: ['Unisoc SC9863A', '4GB', '6.5 inch IPS LCD', '50MP chính + 2MP macro', '8MP', '5000 mAh', '10W', 'IP52', '4G'],
  'X30 5G': ['Snapdragon 695', '8GB', '6.43 inch AMOLED 90Hz', '50MP chính + 13MP góc rộng', '16MP', '4200 mAh', '33W', 'IP67', '5G'],
};
// Máy tính bảng: [chip, màn hình, camera, pin, bút cảm ứng]
const TABLETS = {
  'iPad 10th Gen': ['Apple A14 Bionic', '10.9 inch Liquid Retina', '12MP', '7606 mAh', 'Có (Apple Pencil USB-C, bán riêng)'],
  'iPad Air M2': ['Apple M2', '11 inch Liquid Retina', '12MP', '7606 mAh', 'Có (Apple Pencil Pro, bán riêng)'],
  'iPad Pro 11 M4': ['Apple M4', '11 inch Ultra Retina XDR (OLED)', '12MP', '8160 mAh', 'Có (Apple Pencil Pro, bán riêng)'],
  'iPad Pro 13 M4': ['Apple M4', '13 inch Ultra Retina XDR (OLED)', '12MP', '10290 mAh', 'Có (Apple Pencil Pro, bán riêng)'],
  'iPad mini 6': ['Apple A15 Bionic', '8.3 inch Liquid Retina', '12MP', '5124 mAh', 'Có (Apple Pencil 2, bán riêng)'],
  'Galaxy Tab S9+': ['Snapdragon 8 Gen 2 for Galaxy', '12.4 inch Dynamic AMOLED 2X 120Hz', '13MP + 8MP góc rộng', '10090 mAh', 'Có (S Pen bán kèm)'],
  'Galaxy Tab S9': ['Snapdragon 8 Gen 2 for Galaxy', '11 inch Dynamic AMOLED 2X 120Hz', '13MP', '8400 mAh', 'Có (S Pen bán kèm)'],
  'Galaxy Tab A9+': ['Snapdragon 695', '11 inch TFT LCD 90Hz', '8MP', '7040 mAh', 'Không hỗ trợ'],
  'Galaxy Tab A9': ['MediaTek Helio G99', '8.7 inch TFT LCD', '8MP', '5100 mAh', 'Không hỗ trợ'],
  'Xiaomi Pad 6': ['Snapdragon 870', '11 inch IPS LCD 144Hz', '13MP', '8840 mAh', 'Có (bán riêng)'],
  'Redmi Pad SE': ['Snapdragon 680', '11 inch IPS LCD 90Hz', '8MP', '8000 mAh', 'Không hỗ trợ'],
  'Tab M10 Plus': ['MediaTek Helio G80', '10.61 inch IPS 2K', '8MP', '7700 mAh', 'Có (bán riêng)'],
  'Tab P11': ['Snapdragon 662', '11 inch IPS 2K', '13MP', '7500 mAh', 'Có (bán riêng)'],
};
// Laptop: [chip, card đồ họa, màn hình]
const LAPTOPS = {
  'MacBook Air M2 13 inch': ['Apple M2 (8 nhân CPU, 8 nhân GPU)', 'GPU tích hợp Apple M2', '13.6 inch Liquid Retina'],
  'MacBook Air M3 13 inch': ['Apple M3 (8 nhân CPU, 8 nhân GPU)', 'GPU tích hợp Apple M3', '13.6 inch Liquid Retina'],
  'MacBook Air M3 15 inch': ['Apple M3 (8 nhân CPU, 10 nhân GPU)', 'GPU tích hợp Apple M3', '15.3 inch Liquid Retina'],
  'MacBook Pro 14 M3': ['Apple M3 (8 nhân CPU, 10 nhân GPU)', 'GPU tích hợp Apple M3', '14.2 inch Liquid Retina XDR'],
  'MacBook Pro 16 M3 Pro': ['Apple M3 Pro (12 nhân CPU, 18 nhân GPU)', 'GPU tích hợp Apple M3 Pro', '16.2 inch Liquid Retina XDR'],
  'Vivobook Pro 15 OLED': ['Intel Core i5-13500H', 'NVIDIA RTX 3050 4GB', '15.6 inch 2.8K OLED 120Hz'],
  'Vivobook 15': ['Intel Core i5-1235U', 'Intel Iris Xe', '15.6 inch FHD'],
  'Zenbook 14 OLED': ['Intel Core Ultra 5 125H', 'Intel Arc Graphics', '14 inch 2.8K OLED 120Hz'],
  'TUF Gaming F15': ['Intel Core i5-12500H', 'NVIDIA RTX 4050 6GB', '15.6 inch FHD 144Hz'],
  'ROG Strix G16': ['Intel Core i7-13650HX', 'NVIDIA RTX 4060 8GB', '16 inch FHD+ 165Hz'],
  'Inspiron 15 3520': ['Intel Core i5-1235U', 'Intel Iris Xe', '15.6 inch FHD 120Hz'],
  'Inspiron 14 Plus 7440': ['Intel Core Ultra 7 155H', 'Intel Arc Graphics', '14 inch 2.8K'],
  'XPS 13 9340': ['Intel Core Ultra 7 155H', 'Intel Arc Graphics', '13.4 inch FHD+'],
  'Vostro 3510': ['Intel Core i5-1135G7', 'Intel Iris Xe', '15.6 inch FHD'],
  'Latitude 5440': ['Intel Core i5-1335U', 'Intel Iris Xe', '14 inch FHD'],
  'Pavilion 15': ['Intel Core i5-1235U', 'Intel Iris Xe', '15.6 inch FHD'],
  'Envy x360 14': ['Intel Core Ultra 5 125U', 'Intel Graphics', '14 inch 2.8K OLED cảm ứng'],
  'ProBook 450 G9': ['Intel Core i5-1235U', 'Intel Iris Xe', '15.6 inch FHD'],
  'Omen 16': ['Intel Core i7-13700HX', 'NVIDIA RTX 4060 8GB', '16.1 inch FHD 165Hz'],
  'ThinkPad E14 Gen 5': ['Intel Core i5-1335U', 'Intel Iris Xe', '14 inch WUXGA'],
  'IdeaPad Slim 5': ['AMD Ryzen 5 7530U', 'AMD Radeon Graphics', '14 inch WUXGA'],
  'Legion 5 Pro': ['AMD Ryzen 7 7745HX', 'NVIDIA RTX 4060 8GB', '16 inch WQXGA 165Hz'],
  'Yoga 7i 14': ['Intel Core Ultra 5 125H', 'Intel Arc Graphics', '14 inch WUXGA OLED cảm ứng'],
  'Aspire 5': ['Intel Core i5-1235U', 'Intel Iris Xe', '15.6 inch FHD'],
  'Swift Go 14': ['Intel Core Ultra 5 125H', 'Intel Arc Graphics', '14 inch 2.8K OLED'],
  'Nitro 5': ['Intel Core i5-12500H', 'NVIDIA RTX 3050 4GB', '15.6 inch FHD 144Hz'],
  'Predator Helios 300': ['Intel Core i7-12700H', 'NVIDIA RTX 3060 6GB', '15.6 inch QHD 165Hz'],
  'Modern 14': ['Intel Core i5-1235U', 'Intel Iris Xe', '14 inch FHD'],
  'Katana 15': ['Intel Core i7-13620H', 'NVIDIA RTX 4060 8GB', '15.6 inch FHD 144Hz'],
  'Stealth 16': ['Intel Core Ultra 7 155H', 'NVIDIA RTX 4070 8GB', '16 inch QHD+ 240Hz'],
};

const TABLES = {
  'dien-thoai': [PHONES, ([chip, ram, screen, rear, front, battery, charge, water, net]) => ({ 'Chip xử lý': chip, RAM: ram, 'Màn hình': screen, 'Camera sau': rear, 'Camera trước': front, Pin: battery, 'Sạc nhanh': charge, 'Kháng nước': water, 'Mạng di động': net })],
  'may-tinh-bang': [TABLETS, ([chip, screen, camera, battery, pen]) => ({ 'Chip xử lý': chip, 'Màn hình': screen, Camera: camera, Pin: battery, 'Bút cảm ứng': pen })],
  laptop: [LAPTOPS, ([chip, gpu, screen]) => ({ 'Chip xử lý': chip, 'Card đồ họa': gpu, 'Màn hình': screen })],
};

// Mẫu máy dài nhất mà tên sản phẩm bắt đầu bằng (VD "iPhone 15 Pro 128GB" -> "iPhone 15 Pro", không lẫn "iPhone 15")
function modelOf(categorySlug, title) {
  const table = TABLES[categorySlug]?.[0];
  if (!table) return null;
  const t = String(title || '').trim().toLowerCase();
  return Object.keys(table).filter((m) => t === m.toLowerCase() || t.startsWith(m.toLowerCase() + ' ')).sort((a, b) => b.length - a.length)[0] || null;
}

// Thông số chính đúng theo mẫu máy, hoặc null nếu không có trong bảng
function deviceSpecsFor(categorySlug, title) {
  const model = modelOf(categorySlug, title);
  if (!model) return null;
  const [table, toSpecs] = TABLES[categorySlug];
  return toSpecs(table[model]);
}

module.exports = { deviceSpecsFor, modelOf, PHONES, TABLETS, LAPTOPS };
