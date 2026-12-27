import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.model.js';
import { Team } from '../src/models/Team.model.js';
import { Match } from '../src/models/Match.model.js';
import { Notification } from '../src/models/Notification.model.js';
import {
  APPROVAL_STATUS,
  MATCH_FORMATS,
  MATCH_STATUS,
  ROLES,
} from '../src/utils/constants.js';

const TEST_MONGO_URI =
  process.env.MONGO_TEST_URI ||
  'mongodb://127.0.0.1:27017/cricketbuzz_admin_test?replicaSet=rs0&directConnection=true';

const app = createApp();

beforeAll(async () => {
  await mongoose.connect(TEST_MONGO_URI, { serverSelectionTimeoutMS: 5000 });
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Team.deleteMany({}),
    Match.deleteMany({}),
    Notification.deleteMany({}),
  ]);
});

afterAll(async () => {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

describe('Admin dashboard stats', () => {
  it('blocks unauthenticated users and non-admin roles', async () => {
    const anon = await request(app).get('/api/v1/admin/dashboard/stats');
    expect(anon.status).toBe(401);

    const registration = await request(app).post('/api/v1/auth/register').send({
      name: 'Viewer',
      email: 'viewer-admin@test.local',
      password: 'Password123',
      role: ROLES.VIEWER,
    });

    const viewer = await request(app)
      .get('/api/v1/admin/dashboard/stats')
      .set('Cookie', registration.headers['set-cookie'][0]);
    expect(viewer.status).toBe(403);
  });

  it('returns platform counts for a Super Admin', async () => {
    const admin = await User.create({
      name: 'Super Admin',
      email: 'admin@test.local',
      password: 'Password123',
      role: ROLES.SUPER_ADMIN,
      approvalStatus: APPROVAL_STATUS.APPROVED,
    });
    const conductor = await User.create({
      name: 'Pending Conductor',
      email: 'conductor-admin@test.local',
      password: 'Password123',
      role: ROLES.CONDUCTOR,
      approvalStatus: APPROVAL_STATUS.PENDING,
    });
    await User.create({
      name: 'Viewer',
      email: 'viewer-stats@test.local',
      password: 'Password123',
      role: ROLES.VIEWER,
      approvalStatus: APPROVAL_STATUS.APPROVED,
    });

    const login = await request(app).post('/api/v1/auth/login').send({
      email: admin.email,
      password: 'Password123',
    });
    expect(login.status).toBe(200);

    const [activeTeam, inactiveTeam] = await Team.create([
      {
        ownerId: conductor._id,
        name: 'Active Team',
        shortName: 'ACT',
        isActive: true,
      },
      {
        ownerId: conductor._id,
        name: 'Inactive Team',
        shortName: 'INA',
        isActive: false,
      },
    ]);

    await Match.create([
      {
        ownerId: conductor._id,
        title: 'Live Match',
        teamAId: activeTeam._id,
        teamBId: inactiveTeam._id,
        format: MATCH_FORMATS.T20,
        oversPerInnings: 20,
        matchDate: new Date(),
        venue: 'Ground A',
        status: MATCH_STATUS.LIVE,
      },
      {
        ownerId: conductor._id,
        title: 'Paused Match',
        teamAId: activeTeam._id,
        teamBId: inactiveTeam._id,
        format: MATCH_FORMATS.T20,
        oversPerInnings: 20,
        matchDate: new Date(),
        venue: 'Ground B',
        status: MATCH_STATUS.PAUSED,
      },
    ]);

    const response = await request(app)
      .get('/api/v1/admin/dashboard/stats')
      .set('Cookie', login.headers['set-cookie'][0]);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: 'Admin dashboard statistics fetched successfully.',
      data: {
        totalUsers: 2,
        totalConductors: 1,
        pendingApprovals: 1,
        totalTeams: 1,
        totalMatches: 2,
        liveMatches: 2,
      },
    });
  });

  it('lists, approves, and rejects pending conductor applications', async () => {
    const admin = await User.create({
      name: 'Super Admin',
      email: 'admin-review@test.local',
      password: 'Password123',
      role: ROLES.SUPER_ADMIN,
      approvalStatus: APPROVAL_STATUS.APPROVED,
    });
    const pendingApprove = await User.create({
      name: 'Approved Conductor',
      email: 'approve@test.local',
      password: 'Password123',
      role: ROLES.CONDUCTOR,
      approvalStatus: APPROVAL_STATUS.PENDING,
      phone: '1234567890',
      organization: 'Cricket Club',
      bio: 'Experienced tournament conductor',
    });
    const pendingReject = await User.create({
      name: 'Rejected Conductor',
      email: 'reject@test.local',
      password: 'Password123',
      role: ROLES.CONDUCTOR,
      approvalStatus: APPROVAL_STATUS.PENDING,
    });

    const login = await request(app).post('/api/v1/auth/login').send({
      email: admin.email,
      password: 'Password123',
    });
    const cookie = login.headers['set-cookie'][0];

    const pending = await request(app)
      .get('/api/v1/admin/conductors/pending')
      .set('Cookie', cookie);
    expect(pending.status).toBe(200);
    expect(pending.body.data).toHaveLength(2);
    expect(pending.body.data[0]).toMatchObject({
      name: 'Rejected Conductor',
      email: 'reject@test.local',
      approvalStatus: APPROVAL_STATUS.PENDING,
    });

    const details = await request(app)
      .get(`/api/v1/admin/conductors/${pendingApprove._id}`)
      .set('Cookie', cookie);
    expect(details.status).toBe(200);
    expect(details.body.data).toMatchObject({
      name: 'Approved Conductor',
      phone: '1234567890',
      organization: 'Cricket Club',
      bio: 'Experienced tournament conductor',
    });

    const approved = await request(app)
      .patch(`/api/v1/admin/conductors/${pendingApprove._id}/approve`)
      .set('Cookie', cookie);
    expect(approved.status).toBe(200);
    expect(approved.body.data.approvalStatus).toBe(APPROVAL_STATUS.APPROVED);

    const rejected = await request(app)
      .patch(`/api/v1/admin/conductors/${pendingReject._id}/reject`)
      .set('Cookie', cookie)
      .send({ reason: 'Application details are incomplete.' });
    expect(rejected.status).toBe(200);
    expect(rejected.body.data).toMatchObject({
      approvalStatus: APPROVAL_STATUS.REJECTED,
      approvalNote: 'Application details are incomplete.',
    });

    const notifications = await Notification.find({
      recipientId: { $in: [pendingApprove._id, pendingReject._id] },
    }).lean();
    expect(notifications).toHaveLength(2);
    expect(notifications.map((n) => n.type).sort()).toEqual([
      'account_approved',
      'account_rejected',
    ]);

    const alreadyReviewed = await request(app)
      .patch(`/api/v1/admin/conductors/${pendingApprove._id}/approve`)
      .set('Cookie', cookie);
    expect(alreadyReviewed.status).toBe(409);
  });

  it('lists, searches, and blocks or unblocks platform users', async () => {
    const admin = await User.create({
      name: 'Super Admin',
      email: 'admin-users@test.local',
      password: 'Password123',
      role: ROLES.SUPER_ADMIN,
      approvalStatus: APPROVAL_STATUS.APPROVED,
    });
    const viewer = await User.create({
      name: 'Alpha [Viewer]',
      email: 'alpha.viewer@test.local',
      password: 'Password123',
      role: ROLES.VIEWER,
      approvalStatus: APPROVAL_STATUS.APPROVED,
    });
    await User.create({
      name: 'Beta Conductor',
      email: 'beta.conductor@test.local',
      password: 'Password123',
      role: ROLES.CONDUCTOR,
      approvalStatus: APPROVAL_STATUS.APPROVED,
    });

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: admin.email,
      password: 'Password123',
    });
    const adminCookie = adminLogin.headers['set-cookie'][0];

    const list = await request(app)
      .get('/api/v1/admin/users')
      .query({ search: 'alpha [viewer]', role: 'viewer', status: 'active' })
      .set('Cookie', adminCookie);
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0]).toMatchObject({
      name: 'Alpha [Viewer]',
      email: 'alpha.viewer@test.local',
      role: ROLES.VIEWER,
      isActive: true,
    });

    const viewerLogin = await request(app).post('/api/v1/auth/login').send({
      email: viewer.email,
      password: 'Password123',
    });
    const viewerCookie = viewerLogin.headers['set-cookie'][0];

    const blocked = await request(app)
      .patch(`/api/v1/admin/users/${viewer._id}/status`)
      .set('Cookie', adminCookie)
      .send({ isActive: false });
    expect(blocked.status).toBe(200);
    expect(blocked.body.data.isActive).toBe(false);

    const revoked = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', viewerCookie);
    expect(revoked.status).toBe(401);

    const unblocked = await request(app)
      .patch(`/api/v1/admin/users/${viewer._id}/status`)
      .set('Cookie', adminCookie)
      .send({ isActive: true });
    expect(unblocked.status).toBe(200);
    expect(unblocked.body.data.isActive).toBe(true);

    const relogin = await request(app).post('/api/v1/auth/login').send({
      email: viewer.email,
      password: 'Password123',
    });
    expect(relogin.status).toBe(200);

    const details = await request(app)
      .get(`/api/v1/admin/users/${viewer._id}`)
      .set('Cookie', adminCookie);
    expect(details.status).toBe(200);
    expect(details.body.data).toMatchObject({
      id: String(viewer._id),
      email: 'alpha.viewer@test.local',
      role: ROLES.VIEWER,
      isActive: true,
    });

    const adminExcluded = await request(app)
      .get('/api/v1/admin/users')
      .query({ search: 'admin-users' })
      .set('Cookie', adminCookie);
    expect(adminExcluded.body.data).toHaveLength(0);
  });
});
