import api from './api';

export const productService = {
  async getProducts(params = {}) {
    const { data } = await api.get('/products', { params });
    return data;
  },
  // Khoảng giá / thông số thực tế (thấp nhất - cao nhất) làm giới hạn cho thanh kéo lọc
  // Số liệu thật cho trang chủ: số sản phẩm đang bán, điểm đánh giá trung bình (KAN-47)
  async getHomeStats() {
    const { data } = await api.get('/products/home-stats');
    return data.data;
  },
  async getFilterRanges(params = {}) {
    const { data } = await api.get('/products/filter-ranges', { params });
    return data.data;
  },
  async getProductBySlug(slug) {
    const { data } = await api.get(`/products/${slug}`);
    return data.data;
  },
  async getRelated(productId) {
    const { data } = await api.get(`/products/${productId}/related`);
    return data.data;
  },
  async compare(ids) {
    const { data } = await api.post('/products/compare', { ids });
    return data.data;
  },
  async getReviews(productId) {
    const { data } = await api.get(`/products/${productId}/reviews`);
    return data.data;
  },
  // Danh sách có lọc / sắp xếp + tổng quan nhiều tiêu chí: params { star, withImages, sort, page, limit }
  async getReviewPage(productId, params = {}) {
    const { data } = await api.get(`/products/${productId}/reviews`, { params });
    return data;
  },
  // Tiêu chí + thẻ nhận xét nhanh (ít thay đổi -> nhớ trong phiên)
  getReviewOptions() {
    if (!this._reviewOptions) {
      this._reviewOptions = api.get('/reviews/options').then((r) => r.data.data).catch((err) => { this._reviewOptions = null; throw err; });
    }
    return this._reviewOptions;
  },
  async toggleReviewHelpful(productId, reviewId) {
    const { data } = await api.post(`/products/${productId}/reviews/${reviewId}/helpful`);
    return data.data;
  },
  async createReview(productId, payload) {
    const { data } = await api.post(`/products/${productId}/reviews`, payload);
    return data.data;
  },
  async updateReview(productId, reviewId, payload) {
    const { data } = await api.put(`/products/${productId}/reviews/${reviewId}`, payload);
    return data.data;
  },
  async getQuestions(productId) {
    const { data } = await api.get(`/products/${productId}/questions`);
    return data.data;
  },
  async createQuestion(productId, content) {
    const { data } = await api.post(`/products/${productId}/questions`, { content });
    return data.data;
  },
  async answerQuestion(questionId, content) {
    const { data } = await api.post(`/products/questions/${questionId}/answers`, { content });
    return data.data;
  },
  async getCategories() {
    const { data } = await api.get('/categories');
    return data.data;
  },
  async getBrands() {
    const { data } = await api.get('/brands');
    return data.data;
  }
};
