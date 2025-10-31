const request = require('supertest');
const app = require('../../src/api');

const API_HEALTH_CHECK = '/api/v1/health';

describe('GET /health Failed checks', () => {
  it('Should fail with 500 status code', async () => {
    const res = await request(app).get(API_HEALTH_CHECK);
    console.log(res.body);
    expect(res.status).toEqual(500);
  });
});

// describe('GET /health Successful checks', () => {
//   it('Should return 200 status code', async () => {
//     const res = await request(app).get(API_HEALTH_CHECK);
//     expect(res.status).toEqual(200);
//   });
//   it('Should return a JSON response', async () => {
//     const res = await request(app).get(API_HEALTH_CHECK);
//     expect(res.headers['content-type']).toEqual(expect.stringContaining('json'));
//   });
//   it('Should return a JSON response with std properties', async () => {
//     const res = await request(app).get(API_HEALTH_CHECK);
//     expect(res.body).toHaveProperty('status');
//     expect(res.body.status).toBe(200);
//     expect(res.body).toHaveProperty('nodeUptime');
//     expect(res.body).toHaveProperty('timestamp');
//     expect(res.headers['content-type']).toEqual(expect.stringContaining('json'));
//   });

//   it('Should return a JSON response with database properties', async () => {
//     const res = await request(app).get(API_HEALTH_CHECK);
//     expect(res.body).toHaveProperty('database');
//     expect(res.body.database.isconnected).toBe(true);
//     expect(res.body.database).toHaveProperty('queryTime');
//     expect(res.body.database).toHaveProperty('datetime');
//   });

//   // it('Should return a JSON response with docker properties', async () => {
//   //   const res = await request(app).get(API_HEALTH_CHECK);
//   //   expect(res.body).toHaveProperty('docker_image');
//   //   expect(res.body.docker_image).toHaveProperty('name');
//   //   expect(res.body.docker_image).toHaveProperty('version');
//   //   expect(res.body.docker_image).toHaveProperty('uptime');
//   // });

//   it('Should return a JSON response with system properties', async () => {
//     const res = await request(app).get(API_HEALTH_CHECK);
//     expect(res.body).toHaveProperty('system');
//     expect(res.body.system).toHaveProperty('avg_load');
//     expect(res.body.system).toHaveProperty('mem_available');
//     expect(res.body.system).toHaveProperty('cpus');
//     expect(res.body.system).toHaveProperty('hostname');
//     expect(res.body.system).toHaveProperty('platform');
//     expect(res.body.system).toHaveProperty('release');
//     expect(res.body.system).toHaveProperty('uptime');
//     expect(res.body.system).toHaveProperty('version');
//   });

//   it('Should return a JSON response with external_apis properties', async () => {
//     const res = await request(app).get(API_HEALTH_CHECK);
//     expect(res.body).toHaveProperty('external_apis');
//     expect(res.body.external_apis).toHaveProperty('length');
//     expect(res.body.external_apis.length).toBeGreaterThan(0);
//     res.body.external_apis.forEach(api => {
//       expect(api).toHaveProperty('name');
//       expect(api).toHaveProperty('status');
//       expect(api.status).toBe('200');
//       expect(api).toHaveProperty('responseTime');
//       expect(api).toHaveProperty('datetime');
//     });
//   });
// });
