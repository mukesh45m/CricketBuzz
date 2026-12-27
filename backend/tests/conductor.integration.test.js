import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.model.js';
import { Team } from '../src/models/Team.model.js';
import { Match } from '../src/models/Match.model.js';
import { Notification } from '../src/models/Notification.model.js';
import { APPROVAL_STATUS, MATCH_FORMATS, MATCH_STATUS, ROLES } from '../src/utils/constants.js';

const TEST_MONGO_URI =
  process.env.MONGO_TEST_URI ||
  'mongodb://127.0.0.1:27017/cricketbuzz_conductor_test?replicaSet=rs0&directConnection=true';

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

describe('Phase 4 Conductor Dashboard (MongoDB & Isolation)', () => {
  it('blocks unauthenticated users (401) and viewers (403)', async () => {
    const anon = await request(app).get('/api/v1/conductor/overview');
    expect(anon.status).toBe(401);

    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Public Viewer',
      email: 'viewer4@test.local',
      password: 'Password123',
      role: ROLES.VIEWER,
    });
    const viewerCookie = reg.headers['set-cookie'][0];

    const viewerRes = await request(app)
      .get('/api/v1/conductor/overview')
      .set('Cookie', viewerCookie);
    expect(viewerRes.status).toBe(403);
  });

  it('allows pending conductor to inspect overview and approval status', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Pending Cond',
      email: 'pending4@test.local',
      password: 'Password123',
      role: ROLES.CONDUCTOR,
    });
    const cookie = reg.headers['set-cookie'][0];

    const res = await request(app).get('/api/v1/conductor/overview').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body.data.account.approvalStatus).toBe(APPROVAL_STATUS.PENDING);
    expect(res.body.data.stats).toEqual({
      totalTeams: 0,
      totalMatches: 0,
      liveMatches: 0,
      upcomingMatches: 0,
      completedMatches: 0,
    });
    expect(res.body.data.unreadNotifications).toBe(1);
  });

  it('strictly isolates teams, matches, and notifications between conductors', async () => {
    const regA = await request(app).post('/api/v1/auth/register').send({
      name: 'Conductor A',
      email: 'conda@test.local',
      password: 'Password123',
      role: ROLES.CONDUCTOR,
    });
    const cookieA = regA.headers['set-cookie'][0];
    const idA = regA.body.data.user.id;

    const regB = await request(app).post('/api/v1/auth/register').send({
      name: 'Conductor B',
      email: 'condb@test.local',
      password: 'Password123',
      role: ROLES.CONDUCTOR,
    });
    const cookieB = regB.headers['set-cookie'][0];

    const [t1, t2] = await Team.create([
      { ownerId: idA, name: 'Alpha CC', shortName: 'ALP' },
      { ownerId: idA, name: 'Beta CC', shortName: 'BET' },
    ]);
    await Match.create({
      ownerId: idA,
      title: 'ALP vs BET',
      teamAId: t1._id,
      teamBId: t2._id,
      format: MATCH_FORMATS.T20,
      oversPerInnings: 20,
      matchDate: new Date(),
      venue: 'Central Ground',
      status: MATCH_STATUS.UPCOMING,
    });

    const notifA = await Notification.findOne({ recipientId: idA });

    const overviewA = await request(app).get('/api/v1/conductor/overview').set('Cookie', cookieA);
    expect(overviewA.body.data.stats.totalTeams).toBe(2);
    expect(overviewA.body.data.stats.totalMatches).toBe(1);
    expect(overviewA.body.data.recentMatches).toHaveLength(1);

    const overviewB = await request(app).get('/api/v1/conductor/overview').set('Cookie', cookieB);
    expect(overviewB.body.data.stats.totalTeams).toBe(0);
    expect(overviewB.body.data.stats.totalMatches).toBe(0);
    expect(overviewB.body.data.recentMatches).toHaveLength(0);

    // Conductor B cannot mark Conductor A's notification read
    const crossRead = await request(app)
      .patch(`/api/v1/conductor/notifications/${notifA._id}/read`)
      .set('Cookie', cookieB);
    expect(crossRead.status).toBe(404);

    // Conductor A can mark their own notification read
    const ownRead = await request(app)
      .patch(`/api/v1/conductor/notifications/${notifA._id}/read`)
      .set('Cookie', cookieA);
    expect(ownRead.status).toBe(200);
    expect(ownRead.body.data.read).toBe(true);
  });
});
