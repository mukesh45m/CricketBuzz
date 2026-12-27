import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

const app = createApp();

describe('Phase 1 Backend Foundation', () => {
  it('responds from /api/v1/health with structured payload and dependency states', async () => {
    const res = await request(app).get('/api/v1/health');

    // MongoDB may be disconnected during unit tests without a running DB
    expect([200, 503]).toContain(res.status);
    expect(res.body).toMatchObject({
      data: {
        service: 'cricketbuzz-backend',
        environment: 'test',
        dependencies: {
          mongodb: expect.objectContaining({ status: expect.any(String) }),
          redis: expect.objectContaining({ enabled: expect.any(Boolean) }),
        },
      },
    });
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('exposes unversioned /api/health alias', async () => {
    const res = await request(app).get('/api/health');
    expect([200, 503]).toContain(res.status);
    expect(res.body.data.service).toBe('cricketbuzz-backend');
  });

  it('returns structured 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found: GET /api/v1/does-not-exist',
      },
    });
  });

  it('rejects requests from untrusted CORS origins', async () => {
    const res = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://evil.example.com');

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CORS_DENIED');
  });

  it('allows requests from configured CORS origin with credentials header', async () => {
    const res = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'http://localhost:5173');

    expect([200, 503]).toContain(res.status);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });
});
