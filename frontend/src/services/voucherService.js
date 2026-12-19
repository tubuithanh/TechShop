import api from './api';

export const voucherService = {
  async validate(code, orderValue) {
    const { data } = await api.post('/vouchers/validate', { code, orderValue });
    return data.data;
  },
  // Top 3 mã có lợi nhất cho giỏ hàng của khách (đã tính số tiền giảm)
  async suggest(storeId, deliveryMethod) { // deliveryMethod: để biết đơn có phí ship (mã giảm phí vận chuyển, KAN-40)
    const { data } = await api.get('/vouchers/suggest', { params: { storeId: storeId || undefined, deliveryMethod: deliveryMethod || undefined } });
    return data.data;
  },
  // Admin
  async getAll(params = {}) {
    const { data } = await api.get('/vouchers', { params });
    return data.data;
  },
  async create(payload) {
    const { data } = await api.post('/vouchers', payload);
    return data.data;
  },
  async update(id, payload) {
    const { data } = await api.put(`/vouchers/${id}`, payload);
    return data.data;
  },
  async remove(id) {
    const { data } = await api.delete(`/vouchers/${id}`);
    return data;
  }
};
