// seed/accessorySpecs.js - thông số kỹ thuật ĐÚNG theo từng sản phẩm phụ kiện (SỬA LỖI KAN-35 / TS_080).
// Trước đây mọi phụ kiện dùng chung 1 mẫu với giá trị ngẫu nhiên: cân điện tử "20000mAh, Silicone",
// bàn phím "18W, Vải Polyester"... -> sai và làm hỏng chức năng so sánh sản phẩm.
// Giữ đúng các khóa của mẫu thông số danh mục "Phụ kiện" (Công suất/Dung lượng, Tương thích, Kích thước/Chiều dài,
// Chất liệu) để trang chi tiết / so sánh vẫn nhóm đúng; trường nào không áp dụng ghi rõ thay vì để số ngẫu nhiên.

// [mẫu nhận diện tên sản phẩm, thông số] - mục cụ thể đặt trước
const ACCESSORY_SPECS = [
  [/^PowerCore 10000\b/i, {
    'Chất liệu': 'Nhựa PC chống cháy',
    'Công suất/Dung lượng': '10000mAh, sạc nhanh 12W',
    'Kích thước/Chiều dài': '9.2 x 6 x 2.2 cm, 180g',
    'Tương thích': 'Universal (đa thiết bị)',
    'Cổng kết nối': '1 USB-A ra, 1 Micro-USB vào'
  }],
  [/^PowerCore 20000\b/i, {
    'Chất liệu': 'Nhựa PC chống cháy',
    'Công suất/Dung lượng': '20000mAh, sạc nhanh 20W',
    'Kích thước/Chiều dài': '15.8 x 7.4 x 1.9 cm, 356g',
    'Tương thích': 'Universal (đa thiết bị)',
    'Cổng kết nối': '1 USB-C vào/ra, 2 USB-A ra'
  }],
  [/^Sạc nhanh 65W GaN\b/i, {
    'Chất liệu': 'Nhựa PC chống cháy',
    'Công suất/Dung lượng': '65W (công nghệ GaN)',
    'Kích thước/Chiều dài': 'Nhỏ gọn cầm tay, 112g',
    'Tương thích': 'Laptop / Điện thoại / Máy tính bảng',
    'Cổng kết nối': '2 USB-C, 1 USB-A'
  }],
  [/^Cáp USB-C to Lightning\b/i, {
    'Chất liệu': 'Bọc dù (nylon) chống rối',
    'Công suất/Dung lượng': 'Sạc nhanh PD tối đa 20W',
    'Kích thước/Chiều dài': '1m',
    'Tương thích': 'iPhone / iPad cổng Lightning',
    'Cổng kết nối': 'USB-C - Lightning'
  }],
  [/^Cáp sạc nhanh 100W\b/i, {
    'Chất liệu': 'Bọc dù (nylon) chống rối',
    'Công suất/Dung lượng': '100W (PD 5A)',
    'Kích thước/Chiều dài': '2m',
    'Tương thích': 'Laptop / Điện thoại / Máy tính bảng cổng USB-C',
    'Cổng kết nối': 'USB-C - USB-C'
  }],
  [/^Sạc dự phòng (Baseus )?20000mAh\b/i, {
    'Chất liệu': 'Nhựa ABS chống cháy',
    'Công suất/Dung lượng': '20000mAh, sạc nhanh 22.5W',
    'Kích thước/Chiều dài': '15.1 x 7.1 x 2.6 cm, 395g',
    'Tương thích': 'Universal (đa thiết bị)',
    'Cổng kết nối': '1 USB-C vào/ra, 2 USB-A ra'
  }],
  [/^Sạc dự phòng Xiaomi 20000mAh\b/i, {
    'Chất liệu': 'Nhựa PC chống cháy',
    'Công suất/Dung lượng': '20000mAh, sạc nhanh 18W',
    'Kích thước/Chiều dài': '15.4 x 7.4 x 2.7 cm, 440g',
    'Tương thích': 'Universal (đa thiết bị)',
    'Cổng kết nối': '1 USB-C vào/ra, 2 USB-A ra'
  }],
  [/^Đế sạc không dây 3-in-1\b/i, {
    'Chất liệu': 'Nhôm + nhựa ABS',
    'Công suất/Dung lượng': 'Sạc không dây Qi tối đa 15W',
    'Kích thước/Chiều dài': '20 x 10 x 1.2 cm, cáp kèm 1m',
    'Tương thích': 'iPhone / Apple Watch / AirPods (thiết bị có sạc Qi)',
    'Cổng kết nối': 'USB-C vào'
  }],
  [/^Chuột MX Master 3S\b/i, {
    'Chất liệu': 'Nhựa cao cấp, đệm cao su',
    'Công suất/Dung lượng': 'Pin sạc, dùng đến 70 ngày / lần sạc',
    'Kích thước/Chiều dài': '12.5 x 8.4 x 5.1 cm, 141g',
    'Tương thích': 'Windows / macOS / Linux / iPadOS',
    'Kết nối': 'Bluetooth, đầu thu Logi Bolt',
    'Độ phân giải (DPI)': '8000 DPI'
  }],
  [/^Bàn phím MX Keys\b/i, {
    'Chất liệu': 'Khung kim loại, phím nhựa',
    'Công suất/Dung lượng': 'Pin sạc, dùng đến 10 ngày (bật đèn nền) / 5 tháng (tắt đèn)',
    'Kích thước/Chiều dài': '43 x 13.2 x 2.1 cm, 810g',
    'Tương thích': 'Windows / macOS / Linux / iPadOS / Android',
    'Kết nối': 'Bluetooth, đầu thu USB',
    'Đèn nền': 'Có, tự điều chỉnh theo ánh sáng'
  }],
  [/^Chuột M331\b/i, {
    'Chất liệu': 'Nhựa, đệm cao su hai bên',
    'Công suất/Dung lượng': '1 pin AA, dùng đến 24 tháng',
    'Kích thước/Chiều dài': '10.5 x 6.6 x 3.8 cm, 91g',
    'Tương thích': 'Windows / macOS / ChromeOS / Linux',
    'Kết nối': 'Không dây 2.4GHz (đầu thu USB)',
    'Độ phân giải (DPI)': '1000 DPI'
  }],
  [/^Cân điện tử Mi Smart Scale\b/i, {
    'Chất liệu': 'Mặt kính cường lực, đế nhựa ABS',
    'Công suất/Dung lượng': '3 pin AAA; cân tối đa 150kg',
    'Kích thước/Chiều dài': '30 x 30 x 2.2 cm',
    'Tương thích': 'Ứng dụng Mi Fit / Zepp Life (Android, iOS)',
    'Kết nối': 'Bluetooth 5.0'
  }],
  [/^Balo laptop ASUS\b/i, {
    'Chất liệu': 'Vải Polyester chống thấm',
    'Công suất/Dung lượng': 'Dung tích 20L',
    'Kích thước/Chiều dài': '45 x 31 x 15 cm',
    'Tương thích': 'Laptop tối đa 15.6 inch'
  }],
  [/^Chuột gaming ROG Gladius III\b/i, {
    'Chất liệu': 'Nhựa ABS, nút có thể thay switch',
    'Công suất/Dung lượng': 'Có dây, không dùng pin',
    'Kích thước/Chiều dài': '12.3 x 6.8 x 4.4 cm, 79g; cáp 2m',
    'Tương thích': 'Windows / macOS',
    'Kết nối': 'Có dây USB',
    'Độ phân giải (DPI)': '19000 DPI'
  }]
];

const WARRANTY_NOTE = { 'Bảo hành đổi mới': '30 ngày đầu nếu lỗi NSX' };

// Thông số của 1 phụ kiện theo tên; null nếu không có trong bảng (sản phẩm do quản trị thêm tay)
function accessorySpecsFor(title) {
  const hit = ACCESSORY_SPECS.find(([re]) => re.test(String(title || '').trim()));
  return hit ? { ...hit[1] } : null;
}

// Thông số đầy đủ cho seed: thông số đúng của sản phẩm + màu sắc theo phiên bản + bảo hành
function buildAccessorySpecs({ model, variant }) {
  const own = accessorySpecsFor(model) || {
    'Chất liệu': 'Đang cập nhật',
    'Công suất/Dung lượng': 'Đang cập nhật',
    'Kích thước/Chiều dài': 'Đang cập nhật',
    'Tương thích': 'Đang cập nhật'
  };
  return { ...own, 'Màu sắc': variant, ...WARRANTY_NOTE };
}

module.exports = { ACCESSORY_SPECS, accessorySpecsFor, buildAccessorySpecs };
