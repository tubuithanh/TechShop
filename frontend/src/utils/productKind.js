// KAN-59: loại sản phẩm dùng cho trang So sánh - bản giống hệt backend/utils/productKind.js (sửa một bên thì sửa cả bên kia).
// Danh mục "Phụ kiện" gồm nhiều loại khác hẳn nhau nên so sánh theo LOẠI suy ra từ tên; danh mục khác so theo danh mục.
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

export function accessoryKind(title) {
  const hit = ACCESSORY_KINDS.find(([, re]) => re.test(String(title || '')));
  return hit ? hit[0] : 'Phụ kiện khác';
}

// { key, catId, label }: key để so khớp, catId để lọc gợi ý theo danh mục, label để hiển thị
export function compareKind(product) {
  const cat = product?.categoryId;
  const catId = String(cat?._id || cat || product?.categoryCatId || '');
  const slug = cat?.slug || product?.categorySlug;
  if (slug !== 'phu-kien') return { key: catId, catId, label: cat?.name || product?.categoryName || '' };
  const kind = accessoryKind(product.title);
  return { key: `${catId}|${kind}`, catId, label: kind };
}
