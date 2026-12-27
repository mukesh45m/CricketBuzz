import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.model.js';
import { Team } from '../src/models/Team.model.js';
import { Match } from '../src/models/Match.model.js';
import { Innings } from '../src/models/Innings.model.js';
import { INNINGS_STATUS, MATCH_FORMATS, MATCH_STATUS, ROLES } from '../src/utils/constants.js';

const TEST_MONGO_URI =
  process.env.MONGO_TEST_URI ||
  'mongodb://127.0.0.1:27017/cricketbuzz_public_test?replicaSet=rs0&directConnection=true';

const app = createApp();
let teamA;
let teamB;
let liveMatch;

beforeAll(async () => {
  await mongoose.connect(TEST_MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([
    User.deleteMany({}),
    Team.deleteMany({}),
    Match.deleteMany({}),
    Innings.deleteMany({}),
  ]);

  const owner = await User.create({
    name: 'Test Conductor',
    email: 'owner@test.local',
    password: 'Password123',
    role: ROLES.CONDUCTOR,
  });

  [teamA, teamB] = await Team.create([
    { ownerId: owner._id, name: 'Mumbai Strikers', shortName: 'MUM', city: 'Mumbai', isPopular: true },
    { ownerId: owner._id, name: 'Delhi Warriors', shortName: 'DEL', city: 'Delhi', isPopular: false },
  ]);

  liveMatch = await Match.create({
    ownerId: owner._id,
    title: 'MUM vs DEL Qualifier',
    seriesName: 'Premier League 2026',
    teamAId: teamA._id,
    teamBId: teamB._id,
    format: MATCH_FORMATS.T20,
    oversPerInnings: 20,
    matchDate: new Date(),
    venue: 'Wankhede Stadium',
    status: MATCH_STATUS.LIVE,
    currentInningsNumber: 1,
    isFeatured: true,
  });

  await Innings.create({
    matchId: liveMatch._id,
    inningsNumber: 1,
    battingTeamId: teamA._id,
    bowlingTeamId: teamB._id,
    status: INNINGS_STATUS.IN_PROGRESS,
    totalRuns: 142,
    wickets: 3,
    legalBalls: 92,
    overs: '15.2',
    maxOvers: 20,
    runRate: 9.26,
  });

  await Match.create({
    ownerId: owner._id,
    title: 'DEL vs MUM League Game',
    seriesName: 'Premier League 2026',
    teamAId: teamB._id,
    teamBId: teamA._id,
    format: MATCH_FORMATS.ODI,
    oversPerInnings: 50,
    matchDate: new Date(Date.now() + 86400000),
    venue: 'Arun Jaitley Stadium',
    status: MATCH_STATUS.UPCOMING,
  });

  await Match.create({
    ownerId: owner._id,
    title: 'MUM vs DEL Friendly',
    seriesName: 'Winter Cup',
    teamAId: teamA._id,
    teamBId: teamB._id,
    format: MATCH_FORMATS.T10,
    oversPerInnings: 10,
    matchDate: new Date(Date.now() - 86400000),
    venue: 'DY Patil Ground',
    status: MATCH_STATUS.COMPLETED,
    result: {
      winnerTeamId: teamA._id,
      resultType: 'win_runs',
      summary: 'MUM won by 18 runs',
      completedAt: new Date(Date.now() - 80000000),
    },
  });
});

afterAll(async () => {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

describe('Phase 3 Public Endpoints (MongoDB)', () => {
  it('returns homepage overview with featured live, upcoming, results, teams, and counts', async () => {
    const res = await request(app).get('/api/v1/public/home');
    expect(res.status).toBe(200);
    expect(res.body.data.counts).toEqual({ live: 1, upcoming: 1, completed: 1 });
    expect(res.body.data.featuredLive).toHaveLength(1);
    expect(res.body.data.featuredLive[0].innings[0].totalRuns).toBe(142);
    expect(res.body.data.upcomingMatches).toHaveLength(1);
    expect(res.body.data.recentResults[0].result.summary).toBe('MUM won by 18 runs');
    expect(res.body.data.popularTeams).toHaveLength(2);
  });

  it('filters matches by status, format, series, search (team & venue), and paginates', async () => {
    const byStatus = await request(app).get('/api/v1/public/matches?status=active');
    expect(byStatus.status).toBe(200);
    expect(byStatus.body.data).toHaveLength(1);

    const byFormat = await request(app).get('/api/v1/public/matches?format=ODI');
    expect(byFormat.body.data).toHaveLength(1);
    expect(byFormat.body.data[0].format).toBe('ODI');

    const bySearchVenue = await request(app).get('/api/v1/public/matches?search=Wankhede');
    expect(bySearchVenue.body.data).toHaveLength(1);

    const bySearchTeam = await request(app).get('/api/v1/public/matches?search=Strikers');
    expect(bySearchTeam.body.data).toHaveLength(3);

    const paginated = await request(app).get('/api/v1/public/matches?limit=2&page=2');
    expect(paginated.body.data).toHaveLength(1);
    expect(paginated.body.meta).toMatchObject({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });

  it('fetches match detail by id and handles invalid/missing IDs cleanly', async () => {
    const ok = await request(app).get(`/api/v1/public/matches/${liveMatch._id}`);
    expect(ok.status).toBe(200);
    expect(ok.body.data.innings[0].overs).toBe('15.2');

    const bad = await request(app).get('/api/v1/public/matches/not-an-id');
    expect(bad.status).toBe(400);

    const missing = await request(app).get(
      `/api/v1/public/matches/${new mongoose.Types.ObjectId()}`
    );
    expect(missing.status).toBe(404);
  });

  it('filters public teams and aggregates series summaries', async () => {
    const teamsRes = await request(app).get('/api/v1/public/teams?popular=true');
    expect(teamsRes.status).toBe(200);
    expect(teamsRes.body.data).toHaveLength(1);
    expect(teamsRes.body.data[0].shortName).toBe('MUM');

    const seriesRes = await request(app).get('/api/v1/public/series');
    expect(seriesRes.status).toBe(200);
    expect(seriesRes.body.data).toHaveLength(2);
    expect(seriesRes.body.data[0]).toMatchObject({
      name: 'Premier League 2026',
      totalMatches: 2,
      liveMatches: 1,
    });
  });
});
