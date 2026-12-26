// KAN-56 (TS_118) + KAN-57 (TS_119): liên kết mạng xã hội chỉ nhận https://
require('./setup');
const request = require('supertest');
const app = require('../app');
const Admin = require('../models/Admin');
const { isValidSocialUrl } = require('../utils/socialLinks');

describe('TS_118 / TS_119 - liên kết mạng xã hội', () => {
  it('chỉ nhận https://<tên miền> hoặc để trống', () => {
    for (const v of ['fb.com/NEW', 'yt.com/old', 'javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'http://facebook.com/x', 'data:text/html,x', 'https://', 'https://localhost/x', 'https://a.com/ x']) {
      expect([v, isValidSocialUrl(v)]).toEqual([v, false]);
    }
    for (const v of ['', 'https://facebook.com/techshop', 'https://zalo.me/0901234567', 'https://www.youtube.com/@techshop']) {
      expect([v, isValidSocialUrl(v)]).toEqual([v, true]);
    }
  });

  it('PUT /api/settings từ chối giá trị sai, không ghi gì; giá trị đúng vẫn lưu được', async () => {
    await Admin.create({ name: 'Admin', email: 'admin-118@example.com', password: 'admin123', role: 'admin' });
    const token = (await request(app).post('/api/auth/login').send({ email: 'admin-118@example.com', password: 'admin123' })).body.accessToken;
    const put = (body) => request(app).put('/api/settings').set('Authorization', `Bearer ${token}`).send(body);
    for (const facebook of ['fb.com/NEW', "javascript:void(document.title='XSS-TS')"]) {
      const r = await put({ socialLinks: { facebook }, siteName: 'Không được lưu' });
      expect(r.statusCode).toBe(400);
      expect(r.body.message).toMatch(/Liên kết Facebook phải là địa chỉ đầy đủ bắt đầu bằng https:\/\//);
    }
    const ok = await put({ socialLinks: { facebook: ' https://facebook.com/techshop ', zalo: '' } });
    expect(ok.statusCode).toBe(200);
    const saved = (await request(app).get('/api/settings')).body;
    const data = saved.data || saved;
    expect(data.socialLinks.facebook).toBe('https://facebook.com/techshop');
    expect(data.siteName).not.toBe('Không được lưu');
  });
});
