// KAN-55 (TS_117): sửa địa chỉ mặc định với isDefault false không được tạo ra 2 địa chỉ mặc định (QĐ06)
require('./setup');
const request = require('supertest');
const app = require('../app');
const { registerUser } = require('./helpers');

const addr = (label) => ({ label, fullName: 'Khách Test', phoneNumber: '0912345678', addressLine1: '12 Lê Lợi', addressLine2: 'Phường Bến Nghé', city: 'TP. Hồ Chí Minh' });

describe('TS_117 (KAN-55) - sổ địa chỉ luôn đúng 1 địa chỉ mặc định', () => {
  it('bỏ mặc định của địa chỉ mặc định -> địa chỉ khác thành mặc định, chỉ còn 1', async () => {
    const token = (await registerUser()).body.accessToken;
    const auth = (r) => r.set('Authorization', `Bearer ${token}`);
    const home = (await auth(request(app).post('/api/users/addresses')).send({ ...addr('Nhà riêng'), isDefault: true })).body.data;
    const list = (await auth(request(app).post('/api/users/addresses')).send({ ...addr('TSY'), isDefault: false })).body.data;
    const homeId = (home.find((a) => a.label === 'Nhà riêng') || list.find((a) => a.label === 'Nhà riêng'))._id;
    for (let i = 0; i < 2; i++) { // lặp lại 2 lần như mô tả lỗi
      const res = await auth(request(app).put(`/api/users/addresses/${homeId}`)).send({ ...addr('Nhà riêng'), isDefault: false });
      expect(res.statusCode).toBe(200);
      expect(res.body.data.filter((a) => a.isDefault).length).toBe(1);
    }
  });

  it('địa chỉ duy nhất vẫn giữ mặc định', async () => {
    const token = (await registerUser()).body.accessToken;
    const auth = (r) => r.set('Authorization', `Bearer ${token}`);
    const list = (await auth(request(app).post('/api/users/addresses')).send({ ...addr('Nhà riêng'), isDefault: true })).body.data;
    const only = list.find((a) => a.label === 'Nhà riêng');
    const res = await auth(request(app).put(`/api/users/addresses/${only._id}`)).send({ isDefault: false });
    expect(res.body.data.filter((a) => a.isDefault).map((a) => a.label)).toEqual(['Nhà riêng']);
  });
});
