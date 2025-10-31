const request = require('supertest');

const app = require('../../src/api');

const API_PAYMENT_NFC = '/api/v1/payments/nfc';
const API_PAYMENT_VOID = '/api/v1/payments/void';

describe('POST /payments/nfc Successful checks', () => {
  it('Should return 200 status code', async () => {
    const res = await request(app).post(API_PAYMENT_NFC);
    expect(res.status).toEqual(200);
  });
  it('Should return a JSON response', async () => {
    const res = await request(app).post(API_PAYMENT_NFC);
    expect(res.headers['content-type']).toEqual(expect.stringContaining('json'));
  });
});

describe('POST /payments/nfc Failed checks', () => {
  it('Should return 400 status code', async () => {
    const res = await request(app).post(API_PAYMENT_NFC);
    expect(res.status).toEqual(400);
  });
  it('Should return a JSON response', async () => {
    const res = await request(app).post(API_PAYMENT_NFC);
    expect(res.headers['content-type']).toEqual(expect.stringContaining('json'));
  });
});

describe('POST /payments/void Successful checks', () => {
  it('Should return 200 status code', async () => {
    const res = await request(app).post(API_PAYMENT_VOID);
    expect(res.status).toEqual(200);
  });
  it('Should return a JSON response', async () => {
    const res = await request(app).post(API_PAYMENT_VOID);
    expect(res.headers['content-type']).toEqual(expect.stringContaining('json'));
  });
});

describe('POST /payments/void Failed checks', () => {
  it('Should return 400 status code', async () => {
    const res = await request(app).post(API_PAYMENT_VOID);
    expect(res.status).toEqual(400);
  });
  it('Should return a JSON response', async () => {
    const res = await request(app).post(API_PAYMENT_VOID);
    expect(res.headers['content-type']).toEqual(expect.stringContaining('json'));
  });
});
