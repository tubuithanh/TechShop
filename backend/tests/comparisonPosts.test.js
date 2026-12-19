// KAN-44 (TS_089): bài so sánh chỉ ghép sản phẩm cùng danh mục
require('./setup');
const mongoose = require('mongoose');
const Post = require('../models/Post');
const Product = require('../models/Product');
const Category = require('../models/Category');
const { generatePosts } = require('../seed/generatePosts');
const { fixComparisonPosts } = require('../seed/fixComparisonPosts');
const { replaceSecondProduct } = require('../utils/postPairs');

const id = () => new mongoose.Types.ObjectId();

describe('TS_089 (KAN-44) - bài viết so sánh sản phẩm', () => {
  it('script sinh bài viết chỉ ghép sản phẩm cùng danh mục', () => {
    const phone = id(), laptop = id(), watch = id();
    const products = [
      { _id: id(), title: 'Find X7', categoryId: phone }, { _id: id(), title: 'Galaxy S24', categoryId: phone },
      { _id: id(), title: 'Swift Go 14', categoryId: laptop }, { _id: id(), title: 'XPS 13', categoryId: laptop },
      { _id: id(), title: 'Galaxy Watch FE', categoryId: watch } // danh mục chỉ có 1 sản phẩm
    ];
    const byId = new Map(products.map((p) => [String(p._id), p]));
    const posts = generatePosts(400, { admins: [{ _id: id(), name: 'Admin' }], products, categoryNames: ['Điện thoại'], brandNames: ['Samsung'] });
    const comparisons = posts.filter((p) => /^(So sánh|Nên chọn) .+ (và|hay) /.test(p.title));
    expect(comparisons.length).toBeGreaterThan(10);
    for (const p of comparisons) {
      const [a, b] = p.relatedProductIds.map((x) => byId.get(String(x)));
      expect([p.title, String(a.categoryId)]).toEqual([p.title, String(b.categoryId)]);
    }
  });

  it('thay tên sản phẩm thứ hai trong tiêu đề', () => {
    expect(replaceSecondProduct('Nên chọn Find X7 hay Galaxy Watch FE?', 'Galaxy Watch FE', 'Galaxy S24')).toBe('Nên chọn Find X7 hay Galaxy S24?');
    expect(replaceSecondProduct('So sánh C55 và Predator Helios 300: đâu là lựa chọn tốt hơn?', 'Predator Helios 300', 'Galaxy A55'))
      .toBe('So sánh C55 và Galaxy A55: đâu là lựa chọn tốt hơn?');
  });

  it('script sửa dữ liệu thay sản phẩm khác loại bằng sản phẩm cùng loại, chạy lại không đổi gì', async () => {
    const [phone, watch] = await Category.create([{ name: 'Điện thoại', slug: 'dien-thoai' }, { name: 'Đồng hồ', slug: 'dong-ho' }]);
    const mk = (title, cat, price) => Product.create({ title, slug: title.toLowerCase().replace(/\s+/g, '-'), categoryId: cat._id, price, variants: [{ color: 'Đen', price }] });
    const findX7 = await mk('Find X7', phone, 20000000);
    await mk('Galaxy S24', phone, 21000000);
    await mk('Redmi 13C', phone, 3000000);
    const watchFe = await mk('Galaxy Watch FE', watch, 4000000);
    const post = await Post.create({ title: 'Nên chọn Find X7 hay Galaxy Watch FE?', slug: 'nen-chon-find-x7-hay-galaxy-watch-fe-0049', category: 'tu_van', nameAuthor: 'Admin', userId: id(), shortDescription: 'x', content: 'x', relatedProductIds: [findX7._id, watchFe._id] });
    const report = await fixComparisonPosts({ log: () => {} });
    expect(report.fixed).toEqual([{ from: 'Nên chọn Find X7 hay Galaxy Watch FE?', to: 'Nên chọn Find X7 hay Galaxy S24?' }]); // giá gần nhất
    const fresh = await Post.findById(post._id).populate('relatedProductIds', 'title');
    expect(fresh.slug).toBe('nen-chon-find-x7-hay-galaxy-s24-0049');
    expect(fresh.relatedProductIds.map((p) => p.title)).toEqual(['Find X7', 'Galaxy S24']);
    expect((await fixComparisonPosts({ log: () => {} })).fixed).toEqual([]);
  });
});
