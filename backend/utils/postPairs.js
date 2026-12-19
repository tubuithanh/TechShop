// utils/postPairs.js - ghép cặp sản phẩm cho bài viết dạng "So sánh A và B" / "Nên chọn A hay B" (SỬA LỖI KAN-44 / TS_089)
// Trước đây script sinh bài viết chọn ngẫu nhiên 2 sản phẩm bất kỳ -> "So sánh WF-1000XM5 và Swift Go 14",
// "Nên chọn Apple Watch Ultra 2 hay Inspiron 14 Plus"... Nay sản phẩm thứ hai luôn cùng danh mục với sản phẩm thứ nhất.
const COMPARISON_TITLE = /^(So sánh .+ và .+|Nên chọn .+ hay .+)/;

const isComparisonTitle = (title) => COMPARISON_TITLE.test(String(title || ''));
const sameCategory = (a, b) => !!a && !!b && String(a.categoryId) === String(b.categoryId) && String(a._id) !== String(b._id);

// Sản phẩm cùng danh mục, giá gần nhất với sản phẩm gốc (so sánh có ý nghĩa hơn); không có thì null
function closestSameCategory(product, candidates) {
  const price = (p) => Number(p.effectivePrice ?? p.salePrice ?? p.price ?? 0);
  const peers = candidates.filter((c) => sameCategory(product, c));
  if (!peers.length) return null;
  return peers.sort((x, y) => Math.abs(price(x) - price(product)) - Math.abs(price(y) - price(product)))[0];
}

// Chọn ngẫu nhiên 1 sản phẩm cùng danh mục (khác sản phẩm gốc) - dùng khi sinh dữ liệu mẫu
function randomSameCategory(product, candidates, random = Math.random) {
  const peers = candidates.filter((c) => sameCategory(product, c));
  return peers.length ? peers[Math.floor(random() * peers.length)] : null;
}

// Thay tên sản phẩm thứ hai trong tiêu đề bài so sánh
function replaceSecondProduct(title, oldName, newName) {
  const m = String(title).match(/^(So sánh .+ và )(.+?)(: đâu là lựa chọn tốt hơn\?)$/) || String(title).match(/^(Nên chọn .+ hay )(.+?)(\?)$/);
  if (m && m[2] === oldName) return `${m[1]}${newName}${m[3]}`;
  const i = String(title).lastIndexOf(oldName);
  return i >= 0 ? `${title.slice(0, i)}${newName}${title.slice(i + oldName.length)}` : null;
}

module.exports = { isComparisonTitle, sameCategory, closestSameCategory, randomSameCategory, replaceSecondProduct };
