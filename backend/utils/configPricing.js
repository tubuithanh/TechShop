// utils/configPricing.js - kiểm tra giá theo cấu hình trong cùng một dòng máy (SỬA LỖI KAN-45 / TS_090)
// Laptop / màn hình bán mỗi cấu hình là một sản phẩm riêng ("Katana 15 8GB/256GB SSD", "Katana 15 32GB/1TB SSD",
// "Odyssey G5 24 inch"...). Dữ liệu mẫu từng sinh giá ngẫu nhiên cho từng cấu hình nên có 94 cặp bản cấu hình cao
// lại rẻ hơn bản cấu hình thấp (VD Katana 15 32GB/1TB 32.580.000đ < 8GB/256GB 59.650.000đ).
const LAPTOP = /^(.*\S)\s+(\d+)\s*GB\s*\/\s*(\d+)\s*(GB|TB)\s*SSD$/i;
const MONITOR = /^(.*\S)\s+(\d+(?:[.,]\d+)?)\s*inch$/i;

// Tách tên dòng máy + cấu hình từ tên sản phẩm; không phải sản phẩm theo cấu hình thì null
function parseConfig(title) {
  const t = String(title || '').trim();
  let m = t.match(LAPTOP);
  if (m) return { kind: 'laptop', model: m[1], ram: Number(m[2]), storage: Number(m[3]) * (m[4].toUpperCase() === 'TB' ? 1024 : 1), label: `${m[2]}GB/${m[3]}${m[4].toUpperCase()} SSD` };
  m = t.match(MONITOR);
  if (m) return { kind: 'monitor', model: m[1], size: Number(m[2].replace(',', '.')), label: `${m[2]} inch` };
  return null;
}

// a có cấu hình CAO HƠN b (cùng dòng máy) không
function isHigherConfig(a, b) {
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === 'laptop') return a.ram >= b.ram && a.storage >= b.storage && (a.ram > b.ram || a.storage > b.storage);
  return a.size > b.size;
}

const sellingPrice = (p) => Number(p.effectivePrice ?? p.salePrice ?? p.price ?? 0); // giá khách thật sự trả
const groupKey = (p, c) => `${p.categoryId}|${p.brandId || ''}|${c.model.toLowerCase()}`;

// Gom sản phẩm theo dòng máy (cùng danh mục, thương hiệu, tên dòng) - chỉ lấy nhóm có >= 2 cấu hình
function groupByModel(products) {
  const groups = new Map();
  for (const p of products) {
    const c = parseConfig(p.title);
    if (!c) continue;
    const key = groupKey(p, c);
    if (!groups.has(key)) groups.set(key, { model: c.model, items: [] });
    groups.get(key).items.push({ product: p, config: c });
  }
  return [...groups.values()].filter((g) => g.items.length > 1);
}

// Các cặp ngược giá: bản cấu hình cao rẻ hơn bản cấu hình thấp
function findConfigPriceInversions(products) {
  const pairs = [];
  for (const g of groupByModel(products)) {
    for (const hi of g.items) {
      for (const lo of g.items) {
        if (isHigherConfig(hi.config, lo.config) && sellingPrice(hi.product) < sellingPrice(lo.product)) {
          const view = (x) => ({ _id: x.product._id, title: x.product.title, config: x.config.label, price: sellingPrice(x.product) });
          pairs.push({ model: g.model, higher: view(hi), lower: view(lo) });
        }
      }
    }
  }
  return pairs;
}

// Thứ hạng cấu hình trong nhóm (thấp -> cao) để tính giá đề xuất
const rankKey = (c) => (c.kind === 'laptop' ? c.ram * 100000 + c.storage : c.size);
const STEP = { laptop: 0.15, monitor: 0.2 }; // mỗi bậc cấu hình đắt thêm 15% (laptop) / 20% (màn hình)
const roundPrice = (v) => Math.round(v / 10000) * 10000;

// Giá đề xuất cho cả nhóm: giữ mức giá chung của dòng máy (trung vị), tăng dần theo bậc cấu hình
function plannedGroupPrices(group, priceOf = (p) => Number(p.price || 0)) {
  const ranks = [...new Set(group.items.map((x) => rankKey(x.config)))].sort((a, b) => a - b);
  const step = STEP[group.items[0].config.kind];
  const mult = (x) => 1 + step * ranks.indexOf(rankKey(x.config));
  const bases = group.items.map((x) => priceOf(x.product) / mult(x)).sort((a, b) => a - b);
  const base = bases[Math.floor(bases.length / 2)];
  return group.items.map((x) => ({ item: x, price: roundPrice(base * mult(x)) }));
}

module.exports = { parseConfig, isHigherConfig, groupByModel, findConfigPriceInversions, plannedGroupPrices, roundPrice };
