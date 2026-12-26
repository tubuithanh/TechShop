// KAN-36: lập kế hoạch xử lý sản phẩm trùng tên (hàm thuần, không đụng database -> dễ kiểm thử)
//  - Trùng tên nhưng KHÁC thương hiệu: thêm tên thương hiệu vào tên (VD "Sạc dự phòng 20000mAh" -> "Sạc dự phòng Baseus 20000mAh")
//  - Trùng cả tên và thương hiệu (bản sao do dữ liệu mẫu cũ bốc ngẫu nhiên nhiều lần): giữ 1 bản, các bản còn lại
//    chuyển "ngừng bán" (không xóa -> đơn hàng, đánh giá, sổ bảo hành cũ vẫn trỏ đúng sản phẩm)
const norm = (s) => String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();

// Chèn tên thương hiệu sau từ loại đầu tiên nếu tên chưa có thương hiệu: "Sạc dự phòng 20000mAh" + "Baseus"
function withBrand(title, brand) {
  if (!brand || norm(title).includes(norm(brand))) return title;
  const m = String(title).match(/^(.*?)(\s\d.*)$/); // trước con số đầu tiên (dung lượng, kích thước...)
  return m ? `${m[1]} ${brand}${m[2]}` : `${title} ${brand}`;
}

// Bản được giữ: có đơn hàng nhiều nhất, rồi đánh giá thật, lượt bán, rồi tạo sớm nhất
function pickKeeper(items) {
  return [...items].sort((a, b) => (b.orders || 0) - (a.orders || 0) || (b.reviews || 0) - (a.reviews || 0)
    || (b.soldCount || 0) - (a.soldCount || 0) || String(a._id).localeCompare(String(b._id)))[0];
}

/**
 * products: [{ _id, title, brand, isActive, orders, reviews, soldCount }] (chỉ cần sản phẩm đang bán)
 * Trả về { renames: [{ _id, from, to }], deactivate: [{ _id, title, keptId }] }
 */
function planDuplicateFixes(products) {
  const renames = [];
  const deactivate = [];
  const byTitle = new Map();
  for (const p of products.filter((x) => x.isActive !== false)) {
    const k = norm(p.title);
    if (!byTitle.has(k)) byTitle.set(k, []);
    byTitle.get(k).push(p);
  }
  for (const group of byTitle.values()) {
    if (group.length < 2) continue;
    const byBrand = new Map();
    for (const p of group) {
      const b = norm(p.brand);
      if (!byBrand.has(b)) byBrand.set(b, []);
      byBrand.get(b).push(p);
    }
    for (const same of byBrand.values()) {
      const keeper = pickKeeper(same);
      for (const p of same) if (p !== keeper) deactivate.push({ _id: p._id, title: p.title, keptId: keeper._id });
      if (byBrand.size > 1) { // còn hãng khác cùng tên -> phân biệt bằng tên hãng
        const to = withBrand(keeper.title, keeper.brand);
        if (to !== keeper.title) renames.push({ _id: keeper._id, from: keeper.title, to });
      }
    }
  }
  return { renames, deactivate };
}

// Đếm số sản phẩm đang bán nằm trong nhóm trùng tên (để báo cáo trước / sau)
function countDuplicates(products) {
  const n = new Map();
  for (const p of products.filter((x) => x.isActive !== false)) n.set(norm(p.title), (n.get(norm(p.title)) || 0) + 1);
  let items = 0, names = 0;
  for (const c of n.values()) if (c > 1) { items += c; names += 1; }
  return { names, items };
}

module.exports = { planDuplicateFixes, countDuplicates, withBrand, norm };
