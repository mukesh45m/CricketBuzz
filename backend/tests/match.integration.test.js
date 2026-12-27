import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.model.js';
import { Team } from '../src/models/Team.model.js';
import { Player } from '../src/models/Player.model.js';
import { TeamPlayer } from '../src/models/TeamPlayer.model.js';
import { Match } from '../src/models/Match.model.js';
import { Innings } from '../src/models/Innings.model.js';
import {
  APPROVAL_STATUS,
  MATCH_FORMATS,
  MATCH_STATUS,
  PLAYER_ROLES,
  ROLES,
} from '../src/utils/constants.js';

const TEST_MONGO_URI =
  process.env.MONGO_TEST_URI ||
  'mongodb://127.0.0.1:27017/cricketbuzz_match_test?replicaSet=rs0&directConnection=true';

const app = createApp();

async function setupApprovedConductor(email) {
  const user = await User.create({
    name: `Conductor ${email}`,
    email,
    password: 'Password123',
    role: ROLES.CONDUCTOR,
    approvalStatus: APPROVAL_STATUS.APPROVED,
  });
  const loginRes = await request(app)
    .post('/api/v1/auth/login')
    .send({ email, password: 'Password123' });
  return { cookie: loginRes.headers['set-cookie'][0], userId: String(user._id) };
}

async function createTeamWithPlayers(ownerId, name, shortName, count = 3) {
  const team = await Team.create({ ownerId, name, shortName });
  const playerIds = [];
  for (let i = 1; i <= count; i++) {
    const p = await Player.create({
      ownerId,
      name: `${shortName} Player ${i}`,
      role: PLAYER_ROLES.ALL_ROUNDER,
    });
    await TeamPlayer.create({
      ownerId,
      teamId: team._id,
      playerId: p._id,
      isActive: true,
    });
    playerIds.push(String(p._id));
  }
  return { teamId: String(team._id), playerIds };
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
    Match.deleteMany({}),
    Innings.deleteMany({}),
  ]);
});

afterAll(async () => {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

describe('Phase 6 Match Creation, Playing XI, Toss & Lifecycle (MongoDB)', () => {
  it('validates teams, custom overs, and blocks cross-conductor match creation', async () => {
    const condA = await setupApprovedConductor('m6a@test.local');
    const condB = await setupApprovedConductor('m6b@test.local');

    const a1 = await createTeamWithPlayers(condA.userId, 'Alpha Six', 'AL6', 2);
    const b1 = await createTeamWithPlayers(condB.userId, 'Beta Six', 'BT6', 2);

    // Same team rejected
    const sameTeam = await request(app)
      .post('/api/v1/matches')
      .set('Cookie', condA.cookie)
      .send({
        teamAId: a1.teamId,
        teamBId: a1.teamId,
        format: MATCH_FORMATS.T20,
        matchDate: new Date().toISOString(),
        venue: 'Test Ground',
      });
    expect(sameTeam.status).toBe(400);

    // Cross-conductor team rejected
    const cross = await request(app)
      .post('/api/v1/matches')
      .set('Cookie', condA.cookie)
      .send({
        teamAId: a1.teamId,
        teamBId: b1.teamId,
        format: MATCH_FORMATS.T20,
        matchDate: new Date().toISOString(),
        venue: 'Test Ground',
      });
    expect(cross.status).toBe(403);
    expect(cross.body.error.code).toBe('OWNERSHIP_REQUIRED');

    // Custom format requires oversPerInnings
    const a2 = await createTeamWithPlayers(condA.userId, 'Gamma Six', 'GM6', 2);
    const customNoOvers = await request(app)
      .post('/api/v1/matches')
      .set('Cookie', condA.cookie)
      .send({
        teamAId: a1.teamId,
        teamBId: a2.teamId,
        format: MATCH_FORMATS.CUSTOM,
        matchDate: new Date().toISOString(),
        venue: 'Test Ground',
      });
    expect(customNoOvers.status).toBe(400);
  });

  it('enforces Playing XI validation, toss order, transactional start, pause/resume, and completion', async () => {
    const cond = await setupApprovedConductor('life6@test.local');
    const teamA = await createTeamWithPlayers(cond.userId, 'Mumbai Six', 'MU6', 3);
    const teamB = await createTeamWithPlayers(cond.userId, 'Delhi Six', 'DL6', 3);

    const createRes = await request(app)
      .post('/api/v1/matches')
      .set('Cookie', cond.cookie)
      .send({
        teamAId: teamA.teamId,
        teamBId: teamB.teamId,
        format: MATCH_FORMATS.T10,
        matchDate: new Date().toISOString(),
        venue: 'Wankhede',
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.oversPerInnings).toBe(10);
    const matchId = createRes.body.data.id;

    // Cannot start before toss
    const earlyStart = await request(app)
      .post(`/api/v1/matches/${matchId}/start`)
      .set('Cookie', cond.cookie)
      .send({});
    expect(earlyStart.status).toBe(400);

    // Wrong team player rejected in Playing XI
    const badXI = await request(app)
      .put(`/api/v1/matches/${matchId}/playing-xi`)
      .set('Cookie', cond.cookie)
      .send({ teamA: [teamA.playerIds[0], teamB.playerIds[0]], teamB: teamB.playerIds });
    expect(badXI.status).toBe(400);
    expect(badXI.body.error.code).toBe('INVALID_PLAYING_XI');

    // Valid Playing XI
    const goodXI = await request(app)
      .put(`/api/v1/matches/${matchId}/playing-xi`)
      .set('Cookie', cond.cookie)
      .send({ teamA: teamA.playerIds, teamB: teamB.playerIds });
    expect(goodXI.status).toBe(200);

    // Conduct toss: Team B wins & bowls -> Team A bats first
    const tossRes = await request(app)
      .post(`/api/v1/matches/${matchId}/toss`)
      .set('Cookie', cond.cookie)
      .send({ winnerTeamId: teamB.teamId, decision: 'bowl' });
    expect(tossRes.status).toBe(200);
    expect(tossRes.body.data.battingFirstTeamId).toBe(teamA.teamId);
    expect(tossRes.body.data.status).toBe(MATCH_STATUS.TOSS_DONE);

    // Start match transactionally creates Innings 1
    const startRes = await request(app)
      .post(`/api/v1/matches/${matchId}/start`)
      .set('Cookie', cond.cookie)
      .send({
        strikerId: teamA.playerIds[0],
        nonStrikerId: teamA.playerIds[1],
        bowlerId: teamB.playerIds[0],
      });
    expect(startRes.status).toBe(200);
    expect(startRes.body.data.status).toBe(MATCH_STATUS.LIVE);
    expect(startRes.body.data.innings).toHaveLength(1);
    expect(startRes.body.data.innings[0].battingTeamId).toBe(teamA.teamId);

    // Pause -> Resume -> Complete
    const pauseRes = await request(app)
      .post(`/api/v1/matches/${matchId}/pause`)
      .set('Cookie', cond.cookie)
      .send({ reason: 'Rain delay' });
    expect(pauseRes.status).toBe(200);
    expect(pauseRes.body.data.status).toBe(MATCH_STATUS.PAUSED);

    const resumeRes = await request(app)
      .post(`/api/v1/matches/${matchId}/resume`)
      .set('Cookie', cond.cookie);
    expect(resumeRes.status).toBe(200);
    expect(resumeRes.body.data.status).toBe(MATCH_STATUS.LIVE);

    const doneRes = await request(app)
      .post(`/api/v1/matches/${matchId}/complete`)
      .set('Cookie', cond.cookie)
      .send({
        winnerTeamId: teamA.teamId,
        resultType: 'win_runs',
        summary: 'MU6 won by 12 runs',
      });
    expect(doneRes.status).toBe(200);
    expect(doneRes.body.data.status).toBe(MATCH_STATUS.COMPLETED);

    // Cannot toss after completion
    const lateToss = await request(app)
      .post(`/api/v1/matches/${matchId}/toss`)
      .set('Cookie', cond.cookie)
      .send({ winnerTeamId: teamA.teamId, decision: 'bat' });
    expect(lateToss.status).toBe(400);
  });
});
