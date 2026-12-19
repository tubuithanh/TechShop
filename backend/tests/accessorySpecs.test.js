// KAN-35 (TS_080): thông số phụ kiện đúng theo từng sản phẩm, không còn sinh ngẫu nhiên
const { CATEGORY_DEFS, generateProducts } = require('../seed/generateProducts');
const { accessorySpecsFor } = require('../seed/accessorySpecs');

const accessoryModels = () => {
  const def = CATEGORY_DEFS.find((c) => c.slug === 'phu-kien');
  return Object.entries(def.brands).flatMap(([brand, models]) => models.map((model) => ({ brand, model })));
};

describe('TS_080 (KAN-35) - thông số kỹ thuật phụ kiện', () => {
  it('mọi phụ kiện trong seed đều có thông số riêng trong bảng', () => {
    for (const { model } of accessoryModels()) expect(accessorySpecsFor(model)).not.toBeNull();
  });

  it('thông số khớp loại sản phẩm (cân điện tử, bàn phím, chuột, cáp, balo)', () => {
    const scale = accessorySpecsFor('Cân điện tử Mi Smart Scale');
    expect(scale['Công suất/Dung lượng']).not.toMatch(/mAh|\d+W\b/);
    expect(scale['Chất liệu']).not.toMatch(/Polyester|Silicone/);
    expect(accessorySpecsFor('Bàn phím MX Keys')['Công suất/Dung lượng']).not.toMatch(/\d+W\b/);
    expect(accessorySpecsFor('Bàn phím MX Keys')['Kích thước/Chiều dài']).not.toBe('1m');
    expect(accessorySpecsFor('Chuột MX Master 3S')['Kích thước/Chiều dài']).not.toBe('1m');
    expect(accessorySpecsFor('Cáp sạc nhanh 100W')['Công suất/Dung lượng']).toMatch(/100W/);
    expect(accessorySpecsFor('Balo laptop ASUS')['Tương thích']).toMatch(/15\.6 inch/);
  });

  it('chạy seed 2 lần cho cùng thông số (không còn giá trị ngẫu nhiên)', () => {
    const args = { categoryIdBySlug: new Proxy({}, { get: () => 'c' }), brandIdByName: new Proxy({}, { get: () => 'b' }), categoryLabelBySlug: new Proxy({}, { get: () => 'Phụ kiện' }) };
    const specsOf = (list) => list.filter((p) => p._categorySlug === 'phu-kien').map((p) => {
      const { 'Màu sắc': _color, ...rest } = p.specifications;
      return [p.title, rest];
    });
    expect(specsOf(generateProducts(args))).toEqual(specsOf(generateProducts(args)));
  });
});
