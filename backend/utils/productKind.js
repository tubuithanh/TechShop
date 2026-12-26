// KAN-59: loại sản phẩm dùng cho trang So sánh. Danh mục "Phụ kiện" gồm nhiều loại khác hẳn nhau (balo, chuột, sạc...)
// nên trong danh mục này so sánh theo LOẠI suy ra từ tên; các danh mục khác (điện thoại, laptop...) vốn cùng tính chất.
// Bản giống hệt ở frontend/src/utils/productKind.js - sửa một bên thì sửa cả bên kia.
const ACCESSORY_KINDS = [
  ['Sạc dự phòng', /sạc dự phòng|powercore|power ?bank|pin dự phòng/i],
  ['Đế sạc không dây', /đế sạc|sạc không dây|wireless charg/i],
  ['Cáp sạc', /^\s*cáp|\bcable\b/i],
  ['Củ sạc', /củ sạc|sạc nhanh|adapter|\bgan\b/i],
  ['Chuột', /chuột|\bmouse\b/i],
  ['Bàn phím', /bàn phím|keyboard|mx keys/i],
  ['Balo, túi', /balo|ba lô|túi|\bbag\b/i],
  ['Cân điện tử', /\bcân\b|scale/i],
  ['Tai nghe', /tai nghe|earbud|headphone/i],
];
const OTHER = 'Phụ kiện khác';

function accessoryKind(title) {
  const hit = ACCESSORY_KINDS.find(([, re]) => re.test(String(title || '')));
  return hit ? hit[0] : OTHER;
}

// Khóa so sánh: mã danh mục, riêng phụ kiện thêm loại. { key, label }
function compareKind(product) {
  const cat = product?.categoryId;
  const catId = String(cat?._id || cat || '');
  if (cat?.slug !== 'phu-kien') return { key: catId, label: cat?.name || '' };
  const kind = accessoryKind(product.title);
  return { key: `${catId}|${kind}`, label: kind };
}

module.exports = { accessoryKind, compareKind, ACCESSORY_KINDS };
