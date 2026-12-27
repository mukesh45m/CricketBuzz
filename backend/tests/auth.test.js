import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { requireApprovedConductor, requireRole } from '../src/middleware/auth.middleware.js';
import { APPROVAL_STATUS, ROLES } from '../src/utils/constants.js';
import { User } from '../src/models/User.model.js';

const app = createApp();

function runMiddleware(mw, req) {
  return new Promise((resolve) => {
    mw(req, {}, (err) => resolve(err || null));
  });
}

describe('Phase 2 Auth & RBAC Validation / Guards', () => {
  it('blocks unauthenticated access to /api/v1/auth/me', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_REQUIRED');
  });

  it('rejects self-registration as super_admin', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Mallory Hacker',
      email: 'mallory@example.com',
      password: 'Password123',
      role: ROLES.SUPER_ADMIN,
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects weak passwords on registration', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Weak Pass',
      email: 'weak@example.com',
      password: 'password',
      role: ROLES.VIEWER,
    });
    expect(res.status).toBe(400);
    expect(res.body.error.details.some((d) => d.field === 'password')).toBe(true);
  });

  it('rejects invalid login payloads', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'not-an-email',
      password: '',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('never leaks password or tokenVersion in User.toPublicJSON()', () => {
    const user = new User({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'HashedPassword123',
      role: ROLES.CONDUCTOR,
      approvalStatus: APPROVAL_STATUS.PENDING,
      tokenVersion: 4,
    });
    const json = user.toPublicJSON();
    expect(json.password).toBeUndefined();
    expect(json.tokenVersion).toBeUndefined();
    expect(json.email).toBe('jane@example.com');
    expect(json.approvalStatus).toBe(APPROVAL_STATUS.PENDING);
  });

  it('enforces requireRole strictly', async () => {
    const viewerErr = await runMiddleware(requireRole(ROLES.SUPER_ADMIN), {
      user: { role: ROLES.VIEWER },
    });
    expect(viewerErr?.statusCode).toBe(403);
    expect(viewerErr?.code).toBe('FORBIDDEN');

    const adminErr = await runMiddleware(requireRole(ROLES.SUPER_ADMIN), {
      user: { role: ROLES.SUPER_ADMIN },
    });
    expect(adminErr).toBeNull();
  });

  it('enforces requireApprovedConductor status gates', async () => {
    const pendingErr = await runMiddleware(requireApprovedConductor, {
      user: { role: ROLES.CONDUCTOR, approvalStatus: APPROVAL_STATUS.PENDING },
    });
    expect(pendingErr?.statusCode).toBe(403);
    expect(pendingErr?.code).toBe('ACCOUNT_PENDING');

    const rejectedErr = await runMiddleware(requireApprovedConductor, {
      user: { role: ROLES.CONDUCTOR, approvalStatus: APPROVAL_STATUS.REJECTED },
    });
    expect(rejectedErr?.code).toBe('ACCOUNT_REJECTED');

    const suspendedErr = await runMiddleware(requireApprovedConductor, {
      user: { role: ROLES.CONDUCTOR, approvalStatus: APPROVAL_STATUS.SUSPENDED },
    });
    expect(suspendedErr?.code).toBe('ACCOUNT_SUSPENDED');

    const approvedErr = await runMiddleware(requireApprovedConductor, {
      user: { role: ROLES.CONDUCTOR, approvalStatus: APPROVAL_STATUS.APPROVED },
    });
    expect(approvedErr).toBeNull();

    const adminErr = await runMiddleware(requireApprovedConductor, {
      user: { role: ROLES.SUPER_ADMIN, approvalStatus: APPROVAL_STATUS.APPROVED },
    });
    expect(adminErr).toBeNull();
  });
});
