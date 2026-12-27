import fs from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { User } from '../src/models/User.model.js';
import { Team } from '../src/models/Team.model.js';
import { Player } from '../src/models/Player.model.js';
import { TeamPlayer } from '../src/models/TeamPlayer.model.js';
import { Innings } from '../src/models/Innings.model.js';
import { APPROVAL_STATUS, PLAYER_ROLES, ROLES } from '../src/utils/constants.js';

const TEST_MONGO_URI =
  process.env.MONGO_TEST_URI ||
  'mongodb://127.0.0.1:27017/cricketbuzz_team_test?replicaSet=rs0&directConnection=true';

const app = createApp();
const uploadedTestFiles = [];

// Minimal valid 1x1 PNG buffer
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ZkAAAAASUVORK5CYII=',
  'base64'
);

async function registerAndLogin(email, role = ROLES.CONDUCTOR, approved = false) {
  const res = await request(app).post('/api/v1/auth/register').send({
    name: `User ${email}`,
    email,
    password: 'Password123',
    role,
  });
  const cookie = res.headers['set-cookie'][0];
  const userId = res.body.data.user.id;
  if (approved && role === ROLES.CONDUCTOR) {
    await User.updateOne({ _id: userId }, { $set: { approvalStatus: APPROVAL_STATUS.APPROVED } });
  }
  return { cookie, userId };
}

beforeAll(async () => {
  await mongoose.connect(TEST_MONGO_URI, { serverSelectionTimeoutMS: 5000 });
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Team.deleteMany({}),
    Player.deleteMany({}),
    TeamPlayer.deleteMany({}),
    Innings.deleteMany({}),
  ]);
});

afterAll(async () => {
  for (const rel of uploadedTestFiles) {
    await fs.unlink(rel).catch(() => {});
  }
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

describe('Phase 5 Team & Player Management (MongoDB)', () => {
  it('blocks pending conductors from creating teams', async () => {
    const { cookie } = await registerAndLogin('pending5@test.local', ROLES.CONDUCTOR, false);
    const res = await request(app)
      .post('/api/v1/teams')
      .set('Cookie', cookie)
      .send({ name: 'Blocked XI', shortName: 'BLK' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_PENDING');
  });

  it('supports team CRUD, valid PNG logo upload, and rejects invalid file types', async () => {
    const { cookie } = await registerAndLogin('owner5@test.local', ROLES.CONDUCTOR, true);

    const created = await request(app)
      .post('/api/v1/teams')
      .set('Cookie', cookie)
      .send({ name: 'Chennai Kings', shortName: 'chn', city: 'Chennai' });
    expect(created.status).toBe(201);
    expect(created.body.data.shortName).toBe('CHN');
    const teamId = created.body.data.id;

    // Duplicate team name rejected
    const dup = await request(app)
      .post('/api/v1/teams')
      .set('Cookie', cookie)
      .send({ name: 'Chennai Kings', shortName: 'CSK' });
    expect(dup.status).toBe(409);

    // Valid PNG logo upload
    const logoRes = await request(app)
      .post(`/api/v1/teams/${teamId}/logo`)
      .set('Cookie', cookie)
      .attach('logo', TINY_PNG, { filename: 'logo.png', contentType: 'image/png' });
    expect(logoRes.status).toBe(200);
    expect(logoRes.body.data.logoUrl).toMatch(/^\/uploads\/logos\/team-.*\.png$/);
    uploadedTestFiles.push(
      path.join(env.uploadPath, logoRes.body.data.logoUrl.replace('/uploads/', ''))
    );

    // Invalid file type rejected
    const badFile = await request(app)
      .post(`/api/v1/teams/${teamId}/logo`)
      .set('Cookie', cookie)
      .attach('logo', Buffer.from('not an image'), {
        filename: 'evil.txt',
        contentType: 'text/plain',
      });
    expect(badFile.status).toBe(400);
    expect(badFile.body.error.code).toBe('INVALID_FILE_TYPE');

    // Update & soft delete
    const updated = await request(app)
      .patch(`/api/v1/teams/${teamId}`)
      .set('Cookie', cookie)
      .send({ homeVenue: 'Chepauk Stadium' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.homeVenue).toBe('Chepauk Stadium');

    const deleted = await request(app)
      .delete(`/api/v1/teams/${teamId}`)
      .set('Cookie', cookie);
    expect(deleted.status).toBe(200);
  });

  it('manages roster players, enforces unique captain/WK, and exposes public profiles', async () => {
    const { cookie } = await registerAndLogin('roster5@test.local', ROLES.CONDUCTOR, true);
    const teamRes = await request(app)
      .post('/api/v1/teams')
      .set('Cookie', cookie)
      .send({ name: 'Royal Titans', shortName: 'RT' });
    const teamId = teamRes.body.data.id;

    const p1 = await request(app)
      .post(`/api/v1/teams/${teamId}/players`)
      .set('Cookie', cookie)
      .send({ name: 'Player One', role: PLAYER_ROLES.BATSMAN, isCaptain: true, jerseyNumber: 7 });
    expect(p1.status).toBe(201);
    expect(p1.body.data.isCaptain).toBe(true);

    const p2 = await request(app)
      .post(`/api/v1/teams/${teamId}/players`)
      .set('Cookie', cookie)
      .send({
        name: 'Player Two',
        role: PLAYER_ROLES.WICKETKEEPER,
        isCaptain: true,
        isWicketkeeper: true,
        jerseyNumber: 1,
      });
    expect(p2.status).toBe(201);

    // Assigning Player Two as captain automatically clears Player One
    const detail = await request(app).get(`/api/v1/teams/${teamId}`).set('Cookie', cookie);
    const captains = detail.body.data.players.filter((p) => p.isCaptain);
    expect(captains).toHaveLength(1);
    expect(captains[0].name).toBe('Player Two');

    // Public team & player profile endpoints
    const pubTeam = await request(app).get(`/api/v1/public/teams/${teamId}`);
    expect(pubTeam.status).toBe(200);
    expect(pubTeam.body.data.players).toHaveLength(2);

    const pubPlayer = await request(app).get(`/api/v1/public/players/${p2.body.data.id}`);
    expect(pubPlayer.status).toBe(200);
    expect(pubPlayer.body.data.teams[0].shortName).toBe('RT');
    expect(pubPlayer.body.data.careerStats.batting.runs).toBe(0);

    // Remove player
    const rem = await request(app)
      .delete(`/api/v1/teams/${teamId}/players/${p1.body.data.id}`)
      .set('Cookie', cookie);
    expect(rem.status).toBe(200);

    const afterRem = await request(app).get(`/api/v1/public/teams/${teamId}`);
    expect(afterRem.body.data.players).toHaveLength(1);
  });

  it('prevents cross-conductor access to teams and rosters', async () => {
    const condA = await registerAndLogin('ta@test.local', ROLES.CONDUCTOR, true);
    const condB = await registerAndLogin('tb@test.local', ROLES.CONDUCTOR, true);

    const teamRes = await request(app)
      .post('/api/v1/teams')
      .set('Cookie', condA.cookie)
      .send({ name: 'Isolated Squad', shortName: 'ISO' });
    const teamId = teamRes.body.data.id;

    const getOther = await request(app).get(`/api/v1/teams/${teamId}`).set('Cookie', condB.cookie);
    expect(getOther.status).toBe(403);
    expect(getOther.body.error.code).toBe('OWNERSHIP_REQUIRED');

    const patchOther = await request(app)
      .patch(`/api/v1/teams/${teamId}`)
      .set('Cookie', condB.cookie)
      .send({ city: 'Hijacked' });
    expect(patchOther.status).toBe(403);

    const addOther = await request(app)
      .post(`/api/v1/teams/${teamId}/players`)
      .set('Cookie', condB.cookie)
      .send({ name: 'Intruder', role: PLAYER_ROLES.BOWLER });
    expect(addOther.status).toBe(403);
  });
});
