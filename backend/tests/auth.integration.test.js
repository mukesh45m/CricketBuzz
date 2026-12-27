import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.model.js';
import { AuditLog } from '../src/models/AuditLog.model.js';
import { Notification } from '../src/models/Notification.model.js';
import { APPROVAL_STATUS, ROLES } from '../src/utils/constants.js';

const TEST_MONGO_URI =
  process.env.MONGO_TEST_URI ||
  'mongodb://127.0.0.1:27017/cricketbuzz_auth_test?replicaSet=rs0&directConnection=true';

let dbAvailable = false;
const app = createApp();

beforeAll(async () => {
  try {
    await mongoose.connect(TEST_MONGO_URI, { serverSelectionTimeoutMS: 3000 });
    dbAvailable = true;
  } catch {
    dbAvailable = false;
  }
});

beforeEach(async () => {
  if (!dbAvailable) return;
  await Promise.all([
    User.deleteMany({}),
    AuditLog.deleteMany({}),
    Notification.deleteMany({}),
  ]);
});

afterAll(async () => {
  if (dbAvailable && mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

describe('Phase 2 Auth Integration (MongoDB)', () => {
  it('registers a viewer (approved) and sets an HttpOnly cookie without leaking secrets', async () => {
    if (!dbAvailable) return;

    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Virat Viewer',
      email: 'viewer@test.local',
      password: 'Password123',
      role: ROLES.VIEWER,
    });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe(ROLES.VIEWER);
    expect(res.body.data.user.approvalStatus).toBe(APPROVAL_STATUS.APPROVED);
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.user.tokenVersion).toBeUndefined();

    const setCookie = res.headers['set-cookie']?.[0] || '';
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('cb_token=');

    const notifCount = await Notification.countDocuments({ recipientId: res.body.data.user.id });
    expect(notifCount).toBe(1);
    const auditCount = await AuditLog.countDocuments({ action: 'auth.register' });
    expect(auditCount).toBe(1);
  });

  it('registers a conductor with pending approvalStatus and blocks duplicate email', async () => {
    if (!dbAvailable) return;

    const first = await request(app).post('/api/v1/auth/register').send({
      name: 'Club Conductor',
      email: 'conductor@test.local',
      password: 'Password123',
      role: ROLES.CONDUCTOR,
      organization: 'Metro CC',
    });

    expect(first.status).toBe(201);
    expect(first.body.data.user.approvalStatus).toBe(APPROVAL_STATUS.PENDING);

    const duplicate = await request(app).post('/api/v1/auth/register').send({
      name: 'Dup Conductor',
      email: 'conductor@test.local',
      password: 'Password123',
      role: ROLES.CONDUCTOR,
    });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('EMAIL_IN_USE');
  });

  it('supports login, /me, profile update (no role escalation), password change revocation, and logout', async () => {
    if (!dbAvailable) return;

    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Original Name',
      email: 'flow@test.local',
      password: 'Password123',
      role: ROLES.VIEWER,
    });
    const initialCookie = reg.headers['set-cookie'][0];

    // Wrong password rejected
    const badLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'flow@test.local',
      password: 'WrongPassword1',
    });
    expect(badLogin.status).toBe(401);

    // Profile fetch works
    const me = await request(app).get('/api/v1/auth/me').set('Cookie', initialCookie);
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe('flow@test.local');
    expect(me.body.data.unreadNotifications).toBe(1);

    // Role escalation via profile update rejected
    const escalated = await request(app)
      .patch('/api/v1/auth/profile')
      .set('Cookie', initialCookie)
      .send({ name: 'Hacker', role: ROLES.SUPER_ADMIN });
    expect(escalated.status).toBe(400);

    // Valid profile update succeeds
    const updated = await request(app)
      .patch('/api/v1/auth/profile')
      .set('Cookie', initialCookie)
      .send({ name: 'Updated Name', organization: 'Mumbai XI' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.user.name).toBe('Updated Name');

    // Change password revokes old cookie and issues a fresh one
    const pwRes = await request(app)
      .patch('/api/v1/auth/password')
      .set('Cookie', initialCookie)
      .send({ currentPassword: 'Password123', newPassword: 'NewPassword456' });
    expect(pwRes.status).toBe(200);
    const freshCookie = pwRes.headers['set-cookie'][0];

    const revokedCheck = await request(app).get('/api/v1/auth/me').set('Cookie', initialCookie);
    expect(revokedCheck.status).toBe(401);
    expect(revokedCheck.body.error.code).toBe('SESSION_REVOKED');

    const freshCheck = await request(app).get('/api/v1/auth/me').set('Cookie', freshCookie);
    expect(freshCheck.status).toBe(200);

    // Logout revokes tokenVersion & clears cookie
    const logoutRes = await request(app).post('/api/v1/auth/logout').set('Cookie', freshCookie);
    expect(logoutRes.status).toBe(200);

    const postLogoutCheck = await request(app).get('/api/v1/auth/me').set('Cookie', freshCookie);
    expect(postLogoutCheck.status).toBe(401);
  });

  it('blocks suspended users from logging in', async () => {
    if (!dbAvailable) return;

    await User.create({
      name: 'Suspended User',
      email: 'suspended@test.local',
      password: 'Password123',
      role: ROLES.CONDUCTOR,
      approvalStatus: APPROVAL_STATUS.SUSPENDED,
    });

    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'suspended@test.local',
      password: 'Password123',
    });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_SUSPENDED');
  });
});
