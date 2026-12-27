import mongoose from 'mongoose';
import { Match } from '../models/Match.model.js';
import { Team } from '../models/Team.model.js';
import { Innings } from '../models/Innings.model.js';
import { Player } from '../models/Player.model.js';
import { TeamPlayer } from '../models/TeamPlayer.model.js';
import { getOrSetCache } from '../services/cache.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/apiResponse.js';
import { MATCH_STATUS } from '../utils/constants.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function serializeTeamBrief(team) {
  if (!team) return null;
  return {
    id: String(team._id),
    name: team.name,
    shortName: team.shortName,
    logoUrl: team.logoUrl || '',
    city: team.city || '',
    homeVenue: team.homeVenue || '',
    accentColor: team.accentColor || '#00E676',
    isPopular: Boolean(team.isPopular),
  };
}

function serializeInningsSummary(inn) {
  if (!inn) return null;
  return {
    inningsNumber: inn.inningsNumber,
    battingTeamId: String(inn.battingTeamId),
    bowlingTeamId: String(inn.bowlingTeamId),
    status: inn.status,
    totalRuns: inn.totalRuns,
    wickets: inn.wickets,
    overs: inn.overs,
    maxOvers: inn.maxOvers,
    runRate: inn.runRate,
    requiredRunRate: inn.requiredRunRate,
    target: inn.target,
    recentBalls: inn.recentBalls || [],
  };
}

async function hydrateMatches(matches) {
  if (!matches.length) return [];

  const matchIds = matches.map((m) => m._id);
  const inningsDocs = await Innings.find({ matchId: { $in: matchIds } })
    .select(
      'matchId inningsNumber battingTeamId bowlingTeamId status totalRuns wickets overs maxOvers runRate requiredRunRate target recentBalls'
    )
    .sort({ inningsNumber: 1 })
    .lean();

  const inningsByMatch = new Map();
  for (const inn of inningsDocs) {
    const key = String(inn.matchId);
    if (!inningsByMatch.has(key)) inningsByMatch.set(key, []);
    inningsByMatch.get(key).push(serializeInningsSummary(inn));
  }

  return matches.map((m) => {
    const teamA = serializeTeamBrief(m.teamAId);
    const teamB = serializeTeamBrief(m.teamBId);
    const innings = inningsByMatch.get(String(m._id)) || [];

    return {
      id: String(m._id),
      title: m.title || `${teamA?.shortName || 'TBA'} vs ${teamB?.shortName || 'TBA'}`,
      seriesName: m.seriesName || 'Independent Fixture',
      format: m.format,
      oversPerInnings: m.oversPerInnings,
      matchDate: m.matchDate,
      venue: m.venue,
      status: m.status,
      isFeatured: Boolean(m.isFeatured),
      currentInningsNumber: m.currentInningsNumber || 0,
      target: m.target,
      toss: m.toss?.winnerTeamId
        ? {
            winnerTeamId: String(m.toss.winnerTeamId),
            decision: m.toss.decision,
          }
        : null,
      result: m.result?.summary
        ? {
            winnerTeamId: m.result.winnerTeamId ? String(m.result.winnerTeamId) : null,
            resultType: m.result.resultType,
            summary: m.result.summary,
          }
        : null,
      teamA,
      teamB,
      innings,
    };
  });
}

export const getHomeOverview = asyncHandler(async (_req, res) => {
  const { value, cacheHit } = await getOrSetCache('public:home', 10, async () => {
    const populateTeams = [
      { path: 'teamAId', select: 'name shortName logoUrl city homeVenue accentColor isPopular' },
      { path: 'teamBId', select: 'name shortName logoUrl city homeVenue accentColor isPopular' },
    ];

    const [
      liveDocs,
      upcomingDocs,
      resultDocs,
      popularTeamDocs,
      liveCount,
      upcomingCount,
      completedCount,
    ] = await Promise.all([
      Match.find({ status: { $in: [MATCH_STATUS.LIVE, MATCH_STATUS.PAUSED] } })
        .populate(populateTeams)
        .sort({ isFeatured: -1, updatedAt: -1 })
        .limit(8)
        .lean(),
      Match.find({ status: { $in: [MATCH_STATUS.UPCOMING, MATCH_STATUS.TOSS_DONE] } })
        .populate(populateTeams)
        .sort({ matchDate: 1 })
        .limit(6)
        .lean(),
      Match.find({ status: MATCH_STATUS.COMPLETED })
        .populate(populateTeams)
        .sort({ 'result.completedAt': -1, updatedAt: -1 })
        .limit(6)
        .lean(),
      Team.find({ isActive: true })
        .select('name shortName logoUrl city homeVenue accentColor isPopular')
        .sort({ isPopular: -1, createdAt: -1 })
        .limit(8)
        .lean(),
      Match.countDocuments({ status: { $in: [MATCH_STATUS.LIVE, MATCH_STATUS.PAUSED] } }),
      Match.countDocuments({ status: { $in: [MATCH_STATUS.UPCOMING, MATCH_STATUS.TOSS_DONE] } }),
      Match.countDocuments({ status: MATCH_STATUS.COMPLETED }),
    ]);

    const [liveMatches, upcomingMatches, recentResults] = await Promise.all([
      hydrateMatches(liveDocs),
      hydrateMatches(upcomingDocs),
      hydrateMatches(resultDocs),
    ]);

    const featuredLive = liveMatches.filter((m) => m.isFeatured).slice(0, 3);
    const featured = featuredLive.length > 0 ? featuredLive : liveMatches.slice(0, 3);

    return {
      featuredLive: featured,
      liveMatches,
      upcomingMatches,
      recentResults,
      popularTeams: popularTeamDocs.map(serializeTeamBrief),
      counts: {
        live: liveCount,
        upcoming: upcomingCount,
        completed: completedCount,
      },
    };
  });

  res.setHeader('X-Cache', cacheHit ? 'HIT' : 'MISS');
  sendResponse(res, {
    message: 'Homepage overview retrieved.',
    data: value,
  });
});

export const listMatches = asyncHandler(async (req, res) => {
  const { status, format, series, search, page, limit } = req.validatedQuery;
  const cacheKey = `public:matches:${JSON.stringify({ status, format, series, search, page, limit })}`;

  const { value, cacheHit } = await getOrSetCache(cacheKey, 10, async () => {
    const filter = {};

    if (status === 'active') {
      filter.status = { $in: [MATCH_STATUS.LIVE, MATCH_STATUS.PAUSED] };
    } else if (status === MATCH_STATUS.UPCOMING) {
      filter.status = { $in: [MATCH_STATUS.UPCOMING, MATCH_STATUS.TOSS_DONE] };
    } else if (status && status !== 'all') {
      filter.status = status;
    }

    if (format && format !== 'all') {
      filter.format = format;
    }

    if (series) {
      filter.seriesName = new RegExp(escapeRegex(series), 'i');
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      const matchedTeams = await Team.find({
        $or: [{ name: regex }, { shortName: regex }, { city: regex }],
      })
        .select('_id')
        .lean();
      const teamIds = matchedTeams.map((t) => t._id);

      filter.$or = [
        { title: regex },
        { venue: regex },
        { seriesName: regex },
        ...(teamIds.length ? [{ teamAId: { $in: teamIds } }, { teamBId: { $in: teamIds } }] : []),
      ];
    }

    const skip = (page - 1) * limit;
    const sortOrder =
      status === MATCH_STATUS.UPCOMING
        ? { matchDate: 1 }
        : { isFeatured: -1, matchDate: -1, updatedAt: -1 };

    const [docs, total] = await Promise.all([
      Match.find(filter)
        .populate([
          { path: 'teamAId', select: 'name shortName logoUrl city homeVenue accentColor isPopular' },
          { path: 'teamBId', select: 'name shortName logoUrl city homeVenue accentColor isPopular' },
        ])
        .sort(sortOrder)
        .skip(skip)
        .limit(limit)
        .lean(),
      Match.countDocuments(filter),
    ]);

    const items = await hydrateMatches(docs);
    return {
      items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  });

  res.setHeader('X-Cache', cacheHit ? 'HIT' : 'MISS');
  sendResponse(res, {
    message: 'Matches retrieved.',
    data: value.items,
    meta: value.meta,
  });
});

export const getPublicMatchById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid match ID.', 'INVALID_ID');
  }

  const { value, cacheHit } = await getOrSetCache(`public:match:${id}`, 5, async () => {
    const doc = await Match.findById(id)
      .populate([
        { path: 'teamAId', select: 'name shortName logoUrl city homeVenue accentColor isPopular' },
        { path: 'teamBId', select: 'name shortName logoUrl city homeVenue accentColor isPopular' },
      ])
      .lean();

    if (!doc) return null;
    const [hydrated] = await hydrateMatches([doc]);
    return hydrated;
  });

  if (!value) {
    throw new ApiError(404, 'Match not found.', 'NOT_FOUND');
  }

  res.setHeader('X-Cache', cacheHit ? 'HIT' : 'MISS');
  sendResponse(res, {
    message: 'Match retrieved.',
    data: value,
  });
});

export const listTeams = asyncHandler(async (req, res) => {
  const { search, popular, page, limit } = req.validatedQuery;
  const filter = { isActive: true };

  if (popular) {
    filter.isPopular = true;
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { shortName: regex }, { city: regex }];
  }

  const skip = (page - 1) * limit;
  const [docs, total] = await Promise.all([
    Team.find(filter)
      .select('name shortName logoUrl city homeVenue description accentColor isPopular createdAt')
      .sort({ isPopular: -1, name: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Team.countDocuments(filter),
  ]);

  sendResponse(res, {
    message: 'Teams retrieved.',
    data: docs.map((team) => ({
      ...serializeTeamBrief(team),
      description: team.description || '',
    })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const listSeries = asyncHandler(async (_req, res) => {
  const { value, cacheHit } = await getOrSetCache('public:series', 30, async () => {
    const groups = await Match.aggregate([
      {
        $group: {
          _id: '$seriesName',
          totalMatches: { $sum: 1 },
          liveMatches: {
            $sum: {
              $cond: [{ $in: ['$status', [MATCH_STATUS.LIVE, MATCH_STATUS.PAUSED]] }, 1, 0],
            },
          },
          upcomingMatches: {
            $sum: {
              $cond: [{ $in: ['$status', [MATCH_STATUS.UPCOMING, MATCH_STATUS.TOSS_DONE]] }, 1, 0],
            },
          },
          completedMatches: {
            $sum: { $cond: [{ $eq: ['$status', MATCH_STATUS.COMPLETED] }, 1, 0] },
          },
          formats: { $addToSet: '$format' },
          nextMatchDate: { $max: '$matchDate' },
        },
      },
      { $sort: { liveMatches: -1, nextMatchDate: -1 } },
      { $limit: 50 },
    ]);

    return groups.map((g) => ({
      name: g._id || 'Independent Fixture',
      totalMatches: g.totalMatches,
      liveMatches: g.liveMatches,
      upcomingMatches: g.upcomingMatches,
      completedMatches: g.completedMatches,
      formats: g.formats,
      latestDate: g.nextMatchDate,
    }));
  });

  res.setHeader('X-Cache', cacheHit ? 'HIT' : 'MISS');
  sendResponse(res, {
    message: 'Series list retrieved.',
    data: value,
  });
});

export const getPublicTeamById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid team ID.', 'INVALID_ID');
  }

  const team = await Team.findOne({ _id: id, isActive: true }).lean();
  if (!team) {
    throw new ApiError(404, 'Team not found.', 'NOT_FOUND');
  }

  const rosterDocs = await TeamPlayer.find({ teamId: team._id, isActive: true })
    .populate('playerId')
    .sort({ isCaptain: -1, isWicketkeeper: -1, createdAt: 1 })
    .lean();

  const players = rosterDocs
    .filter((entry) => entry.playerId && entry.playerId.isActive)
    .map((entry) => ({
      id: String(entry.playerId._id),
      name: entry.playerId.name,
      role: entry.playerId.role,
      battingStyle: entry.playerId.battingStyle || '',
      bowlingStyle: entry.playerId.bowlingStyle || '',
      nationality: entry.playerId.nationality || '',
      jerseyNumber: entry.jerseyNumber ?? entry.playerId.jerseyNumber ?? null,
      isCaptain: Boolean(entry.isCaptain),
      isWicketkeeper: Boolean(entry.isWicketkeeper),
    }));

  sendResponse(res, {
    message: 'Team retrieved.',
    data: {
      ...serializeTeamBrief(team),
      description: team.description || '',
      players,
    },
  });
});

export const getPublicPlayerById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid player ID.', 'INVALID_ID');
  }

  const player = await Player.findOne({ _id: id, isActive: true }).lean();
  if (!player) {
    throw new ApiError(404, 'Player not found.', 'NOT_FOUND');
  }

  const [links, inningsDocs] = await Promise.all([
    TeamPlayer.find({ playerId: player._id, isActive: true })
      .populate('teamId', 'name shortName logoUrl accentColor isActive')
      .lean(),
    Innings.find({
      $or: [
        { 'battingStats.playerId': player._id },
        { 'bowlingStats.playerId': player._id },
      ],
    })
      .select('matchId battingStats bowlingStats')
      .lean(),
  ]);

  const playerIdStr = String(player._id);
  const matchSet = new Set();
  const batting = { innings: 0, runs: 0, balls: 0, fours: 0, sixes: 0, notOuts: 0, highest: 0 };
  const bowling = { innings: 0, legalBalls: 0, maidens: 0, runs: 0, wickets: 0 };

  for (const inn of inningsDocs) {
    matchSet.add(String(inn.matchId));
    const bat = inn.battingStats?.find((b) => String(b.playerId) === playerIdStr);
    if (bat) {
      batting.innings += 1;
      batting.runs += bat.runs || 0;
      batting.balls += bat.balls || 0;
      batting.fours += bat.fours || 0;
      batting.sixes += bat.sixes || 0;
      if (!bat.isOut) batting.notOuts += 1;
      if ((bat.runs || 0) > batting.highest) batting.highest = bat.runs;
    }

    const bowl = inn.bowlingStats?.find((b) => String(b.playerId) === playerIdStr);
    if (bowl) {
      bowling.innings += 1;
      bowling.legalBalls += bowl.legalBalls || 0;
      bowling.maidens += bowl.maidens || 0;
      bowling.runs += bowl.runs || 0;
      bowling.wickets += bowl.wickets || 0;
    }
  }

  const completedOvers = Math.floor(bowling.legalBalls / 6);
  const remBalls = bowling.legalBalls % 6;

  sendResponse(res, {
    message: 'Player profile retrieved.',
    data: {
      id: playerIdStr,
      name: player.name,
      role: player.role,
      battingStyle: player.battingStyle || '',
      bowlingStyle: player.bowlingStyle || '',
      nationality: player.nationality || '',
      jerseyNumber: player.jerseyNumber ?? null,
      bio: player.bio || '',
      avatarUrl: player.avatarUrl || '',
      teams: links
        .filter((l) => l.teamId && l.teamId.isActive)
        .map((l) => ({
          id: String(l.teamId._id),
          name: l.teamId.name,
          shortName: l.teamId.shortName,
          logoUrl: l.teamId.logoUrl || '',
          accentColor: l.teamId.accentColor || '#00E676',
          isCaptain: Boolean(l.isCaptain),
          isWicketkeeper: Boolean(l.isWicketkeeper),
        })),
      careerStats: {
        matches: matchSet.size,
        batting: {
          ...batting,
          average:
            batting.innings - batting.notOuts > 0
              ? Number((batting.runs / (batting.innings - batting.notOuts)).toFixed(2))
              : batting.runs,
          strikeRate:
            batting.balls > 0 ? Number(((batting.runs / batting.balls) * 100).toFixed(2)) : 0,
        },
        bowling: {
          ...bowling,
          overs: `${completedOvers}.${remBalls}`,
          economy:
            bowling.legalBalls > 0
              ? Number((bowling.runs / (bowling.legalBalls / 6)).toFixed(2))
              : 0,
        },
      },
    },
  });
});
