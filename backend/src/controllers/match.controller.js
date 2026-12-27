import mongoose from 'mongoose';
import { Match } from '../models/Match.model.js';
import { Team } from '../models/Team.model.js';
import { TeamPlayer } from '../models/TeamPlayer.model.js';
import { Innings } from '../models/Innings.model.js';
import { recordAuditLog } from '../services/audit.service.js';
import { cacheInvalidatePrefix } from '../services/cache.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/apiResponse.js';
import {
  FORMAT_DEFAULT_OVERS,
  INNINGS_STATUS,
  MATCH_STATUS,
  ROLES,
} from '../utils/constants.js';

function resolveBattingBowlingTeams(match) {
  const teamAId = String(match.teamAId);
  const teamBId = String(match.teamBId);
  const tossWinnerId = String(match.toss.winnerTeamId);
  const decision = match.toss.decision;

  if (decision === 'bat') {
    return {
      battingTeamId: tossWinnerId,
      bowlingTeamId: tossWinnerId === teamAId ? teamBId : teamAId,
    };
  }
  return {
    battingTeamId: tossWinnerId === teamAId ? teamBId : teamAId,
    bowlingTeamId: tossWinnerId,
  };
}

function serializeTeam(team) {
  if (!team) return null;
  return {
    id: String(team._id),
    name: team.name,
    shortName: team.shortName,
    logoUrl: team.logoUrl || '',
    accentColor: team.accentColor || '#00E676',
  };
}

function serializeMatch(match, innings = []) {
  return {
    id: String(match._id),
    ownerId: String(match.ownerId),
    title:
      match.title ||
      `${match.teamAId?.shortName || 'TBA'} vs ${match.teamBId?.shortName || 'TBA'}`,
    seriesName: match.seriesName || 'Independent Fixture',
    format: match.format,
    oversPerInnings: match.oversPerInnings,
    matchDate: match.matchDate,
    venue: match.venue,
    status: match.status,
    isFeatured: Boolean(match.isFeatured),
    pausedReason: match.pausedReason || '',
    currentInningsNumber: match.currentInningsNumber || 0,
    target: match.target,
    toss: match.toss?.winnerTeamId
      ? {
          winnerTeamId: String(match.toss.winnerTeamId),
          decision: match.toss.decision,
          conductedAt: match.toss.conductedAt,
        }
      : null,
    result: match.result?.summary
      ? {
          winnerTeamId: match.result.winnerTeamId ? String(match.result.winnerTeamId) : null,
          resultType: match.result.resultType,
          summary: match.result.summary,
          completedAt: match.result.completedAt,
        }
      : null,
    playingXI: {
      teamA: (match.playingXI?.teamA || []).map(String),
      teamB: (match.playingXI?.teamB || []).map(String),
    },
    teamA: match.teamAId?.name ? serializeTeam(match.teamAId) : { id: String(match.teamAId) },
    teamB: match.teamBId?.name ? serializeTeam(match.teamBId) : { id: String(match.teamBId) },
    innings: innings.map((inn) => ({
      id: String(inn._id),
      inningsNumber: inn.inningsNumber,
      battingTeamId: String(inn.battingTeamId),
      bowlingTeamId: String(inn.bowlingTeamId),
      status: inn.status,
      totalRuns: inn.totalRuns,
      wickets: inn.wickets,
      overs: inn.overs,
      maxOvers: inn.maxOvers,
      target: inn.target,
      strikerId: inn.strikerId ? String(inn.strikerId) : null,
      nonStrikerId: inn.nonStrikerId ? String(inn.nonStrikerId) : null,
      currentBowlerId: inn.currentBowlerId ? String(inn.currentBowlerId) : null,
    })),
    createdAt: match.createdAt,
    updatedAt: match.updatedAt,
  };
}

export const listOwnMatches = asyncHandler(async (req, res) => {
  const { status, format, page, limit } = req.validatedQuery;
  const filter = {};

  if (req.user.role !== ROLES.SUPER_ADMIN) {
    filter.ownerId = req.user._id;
  }

  if (status === 'active') {
    filter.status = { $in: [MATCH_STATUS.LIVE, MATCH_STATUS.PAUSED] };
  } else if (status && status !== 'all') {
    filter.status = status;
  }

  if (format && format !== 'all') {
    filter.format = format;
  }

  const skip = (page - 1) * limit;
  const [docs, total] = await Promise.all([
    Match.find(filter)
      .populate([
        { path: 'teamAId', select: 'name shortName logoUrl accentColor' },
        { path: 'teamBId', select: 'name shortName logoUrl accentColor' },
      ])
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Match.countDocuments(filter),
  ]);

  const matchIds = docs.map((d) => d._id);
  const inningsDocs = await Innings.find({ matchId: { $in: matchIds } })
    .sort({ inningsNumber: 1 })
    .lean();
  const byMatch = new Map();
  for (const inn of inningsDocs) {
    const key = String(inn.matchId);
    if (!byMatch.has(key)) byMatch.set(key, []);
    byMatch.get(key).push(inn);
  }

  sendResponse(res, {
    message: 'Matches retrieved.',
    data: docs.map((d) => serializeMatch(d, byMatch.get(String(d._id)) || [])),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const createMatch = asyncHandler(async (req, res) => {
  const { title, seriesName, teamAId, teamBId, format, oversPerInnings, matchDate, venue, isFeatured } =
    req.body;

  const [teamA, teamB] = await Promise.all([
    Team.findOne({ _id: teamAId, isActive: true }),
    Team.findOne({ _id: teamBId, isActive: true }),
  ]);

  if (!teamA || !teamB) {
    throw new ApiError(404, 'Both teams must exist and be active.', 'TEAM_NOT_FOUND');
  }

  if (req.user.role !== ROLES.SUPER_ADMIN) {
    if (
      String(teamA.ownerId) !== String(req.user._id) ||
      String(teamB.ownerId) !== String(req.user._id)
    ) {
      throw new ApiError(
        403,
        'You can only create matches between teams you own.',
        'OWNERSHIP_REQUIRED'
      );
    }
  }

  const resolvedOvers = oversPerInnings ?? FORMAT_DEFAULT_OVERS[format] ?? 20;
  const resolvedTitle = title || `${teamA.shortName} vs ${teamB.shortName}`;

  const match = await Match.create({
    ownerId: req.user._id,
    title: resolvedTitle,
    seriesName: seriesName || 'Independent Fixture',
    teamAId: teamA._id,
    teamBId: teamB._id,
    format,
    oversPerInnings: resolvedOvers,
    matchDate: new Date(matchDate),
    venue,
    isFeatured: Boolean(isFeatured),
    status: MATCH_STATUS.UPCOMING,
  });

  await cacheInvalidatePrefix('public:');
  await recordAuditLog({
    req,
    action: 'match.create',
    resourceType: 'Match',
    resourceId: match._id,
    summary: `Created ${format} match: ${resolvedTitle} at ${venue}`,
  });

  const populated = await Match.findById(match._id)
    .populate([
      { path: 'teamAId', select: 'name shortName logoUrl accentColor' },
      { path: 'teamBId', select: 'name shortName logoUrl accentColor' },
    ])
    .lean();

  sendResponse(res, {
    statusCode: 201,
    message: 'Match created successfully.',
    data: serializeMatch(populated, []),
  });
});

export const getOwnMatchDetail = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.resource._id)
    .populate([
      { path: 'teamAId', select: 'name shortName logoUrl accentColor' },
      { path: 'teamBId', select: 'name shortName logoUrl accentColor' },
    ])
    .lean();

  const [innings, rosterA, rosterB] = await Promise.all([
    Innings.find({ matchId: match._id }).sort({ inningsNumber: 1 }).lean(),
    TeamPlayer.find({ teamId: match.teamAId._id, isActive: true })
      .populate('playerId', 'name role jerseyNumber battingStyle bowlingStyle isActive')
      .lean(),
    TeamPlayer.find({ teamId: match.teamBId._id, isActive: true })
      .populate('playerId', 'name role jerseyNumber battingStyle bowlingStyle isActive')
      .lean(),
  ]);

  const mapRoster = (list) =>
    list
      .filter((r) => r.playerId && r.playerId.isActive)
      .map((r) => ({
        id: String(r.playerId._id),
        name: r.playerId.name,
        role: r.playerId.role,
        jerseyNumber: r.jerseyNumber ?? r.playerId.jerseyNumber ?? null,
        isCaptain: Boolean(r.isCaptain),
        isWicketkeeper: Boolean(r.isWicketkeeper),
      }));

  sendResponse(res, {
    message: 'Match details retrieved.',
    data: {
      ...serializeMatch(match, innings),
      squads: {
        teamA: mapRoster(rosterA),
        teamB: mapRoster(rosterB),
      },
    },
  });
});

export const updateMatch = asyncHandler(async (req, res) => {
  const match = req.resource;
  if (
    [MATCH_STATUS.COMPLETED, MATCH_STATUS.CANCELLED].includes(match.status)
  ) {
    throw new ApiError(400, 'Completed or cancelled matches cannot be edited.', 'INVALID_STATE');
  }

  const mutableFields = ['title', 'seriesName', 'venue', 'isFeatured'];
  for (const field of mutableFields) {
    if (req.body[field] !== undefined) match[field] = req.body[field];
  }

  if (req.body.matchDate !== undefined) {
    match.matchDate = new Date(req.body.matchDate);
  }

  if (req.body.format !== undefined || req.body.oversPerInnings !== undefined) {
    if (![MATCH_STATUS.UPCOMING, MATCH_STATUS.TOSS_DONE].includes(match.status)) {
      throw new ApiError(
        400,
        'Format and overs cannot be changed after the match has started.',
        'INVALID_STATE'
      );
    }
    if (req.body.format !== undefined) match.format = req.body.format;
    if (req.body.oversPerInnings !== undefined) {
      match.oversPerInnings = req.body.oversPerInnings;
    } else if (req.body.format && FORMAT_DEFAULT_OVERS[req.body.format]) {
      match.oversPerInnings = FORMAT_DEFAULT_OVERS[req.body.format];
    }
  }

  await match.save();
  await cacheInvalidatePrefix('public:');
  await recordAuditLog({
    req,
    action: 'match.update',
    resourceType: 'Match',
    resourceId: match._id,
    summary: `Updated match ${match.title}`,
    metadata: { fields: Object.keys(req.body) },
  });

  const populated = await Match.findById(match._id)
    .populate([
      { path: 'teamAId', select: 'name shortName logoUrl accentColor' },
      { path: 'teamBId', select: 'name shortName logoUrl accentColor' },
    ])
    .lean();
  const innings = await Innings.find({ matchId: match._id }).sort({ inningsNumber: 1 }).lean();

  sendResponse(res, {
    message: 'Match updated successfully.',
    data: serializeMatch(populated, innings),
  });
});

export const setPlayingXI = asyncHandler(async (req, res) => {
  const match = req.resource;
  if (![MATCH_STATUS.UPCOMING, MATCH_STATUS.TOSS_DONE].includes(match.status)) {
    throw new ApiError(
      400,
      'Playing XI can only be updated before the match starts.',
      'INVALID_STATE'
    );
  }

  const { teamA, teamB } = req.body;

  const [validA, validB] = await Promise.all([
    TeamPlayer.countDocuments({
      teamId: match.teamAId,
      playerId: { $in: teamA },
      isActive: true,
    }),
    TeamPlayer.countDocuments({
      teamId: match.teamBId,
      playerId: { $in: teamB },
      isActive: true,
    }),
  ]);

  if (validA !== teamA.length) {
    throw new ApiError(
      400,
      'One or more selected Team A players do not belong to Team A active squad.',
      'INVALID_PLAYING_XI'
    );
  }
  if (validB !== teamB.length) {
    throw new ApiError(
      400,
      'One or more selected Team B players do not belong to Team B active squad.',
      'INVALID_PLAYING_XI'
    );
  }

  match.playingXI = { teamA, teamB };
  await match.save();

  await recordAuditLog({
    req,
    action: 'match.playing_xi',
    resourceType: 'Match',
    resourceId: match._id,
    summary: `Set Playing XI (${teamA.length} vs ${teamB.length})`,
  });

  sendResponse(res, {
    message: 'Playing XI saved successfully.',
    data: {
      playingXI: { teamA, teamB },
    },
  });
});

export const conductToss = asyncHandler(async (req, res) => {
  const match = req.resource;
  if (![MATCH_STATUS.UPCOMING, MATCH_STATUS.TOSS_DONE].includes(match.status)) {
    throw new ApiError(
      400,
      'Toss can only be conducted before the match starts.',
      'INVALID_STATE'
    );
  }

  const { winnerTeamId, decision } = req.body;
  const teamIds = [String(match.teamAId), String(match.teamBId)];
  if (!teamIds.includes(winnerTeamId)) {
    throw new ApiError(
      400,
      'Toss winner must be one of the two participating teams.',
      'INVALID_TOSS_WINNER'
    );
  }

  match.toss = {
    winnerTeamId,
    decision,
    conductedAt: new Date(),
  };
  match.status = MATCH_STATUS.TOSS_DONE;
  await match.save();

  const { battingTeamId, bowlingTeamId } = resolveBattingBowlingTeams(match);

  await cacheInvalidatePrefix('public:');
  await recordAuditLog({
    req,
    action: 'match.toss',
    resourceType: 'Match',
    resourceId: match._id,
    summary: `Toss conducted — winner chose to ${decision}`,
    metadata: { winnerTeamId, decision },
  });

  sendResponse(res, {
    message: 'Toss recorded successfully.',
    data: {
      status: match.status,
      toss: {
        winnerTeamId,
        decision,
        conductedAt: match.toss.conductedAt,
      },
      battingFirstTeamId: battingTeamId,
      bowlingFirstTeamId: bowlingTeamId,
    },
  });
});

export const startMatch = asyncHandler(async (req, res) => {
  const match = req.resource;
  if (match.status !== MATCH_STATUS.TOSS_DONE) {
    throw new ApiError(
      400,
      match.status === MATCH_STATUS.UPCOMING
        ? 'Conduct the toss before starting the match.'
        : `Cannot start a match in "${match.status}" status.`,
      'INVALID_STATE'
    );
  }

  const { battingTeamId, bowlingTeamId } = resolveBattingBowlingTeams(match);
  const battingIsTeamA = battingTeamId === String(match.teamAId);
  const battingXI = (battingIsTeamA ? match.playingXI?.teamA : match.playingXI?.teamB)?.map(String) || [];
  const bowlingXI = (battingIsTeamA ? match.playingXI?.teamB : match.playingXI?.teamA)?.map(String) || [];

  const { strikerId, nonStrikerId, bowlerId } = req.body || {};
  if (strikerId && nonStrikerId && strikerId === nonStrikerId) {
    throw new ApiError(400, 'Striker and non-striker must be different players.', 'INVALID_OPENERS');
  }
  if (strikerId && battingXI.length && !battingXI.includes(strikerId)) {
    throw new ApiError(400, 'Striker must be in the batting Playing XI.', 'INVALID_OPENERS');
  }
  if (nonStrikerId && battingXI.length && !battingXI.includes(nonStrikerId)) {
    throw new ApiError(400, 'Non-striker must be in the batting Playing XI.', 'INVALID_OPENERS');
  }
  if (bowlerId && bowlingXI.length && !bowlingXI.includes(bowlerId)) {
    throw new ApiError(400, 'Opening bowler must be in the bowling Playing XI.', 'INVALID_OPENERS');
  }

  const session = await mongoose.startSession();
  let innings;
  try {
    await session.withTransaction(async () => {
      const fresh = await Match.findById(match._id).session(session);
      if (fresh.status !== MATCH_STATUS.TOSS_DONE) {
        throw new ApiError(400, 'Match has already been started.', 'INVALID_STATE');
      }

      const [createdInnings] = await Innings.create(
        [
          {
            matchId: fresh._id,
            inningsNumber: 1,
            battingTeamId,
            bowlingTeamId,
            status: INNINGS_STATUS.IN_PROGRESS,
            strikerId: strikerId || null,
            nonStrikerId: nonStrikerId || null,
            currentBowlerId: bowlerId || null,
            maxOvers: fresh.oversPerInnings,
          },
        ],
        { session }
      );
      innings = createdInnings;

      fresh.status = MATCH_STATUS.LIVE;
      fresh.currentInningsNumber = 1;
      await fresh.save({ session });
    });
  } finally {
    await session.endSession();
  }

  await cacheInvalidatePrefix('public:');
  await recordAuditLog({
    req,
    action: 'match.start',
    resourceType: 'Match',
    resourceId: match._id,
    summary: `Started match ${match.title} — Innings 1 live`,
  });

  const populated = await Match.findById(match._id)
    .populate([
      { path: 'teamAId', select: 'name shortName logoUrl accentColor' },
      { path: 'teamBId', select: 'name shortName logoUrl accentColor' },
    ])
    .lean();

  sendResponse(res, {
    message: 'Match is now live!',
    data: serializeMatch(populated, [innings]),
  });
});

export const pauseMatch = asyncHandler(async (req, res) => {
  const match = req.resource;
  if (match.status !== MATCH_STATUS.LIVE) {
    throw new ApiError(400, 'Only a live match can be paused.', 'INVALID_STATE');
  }
  match.status = MATCH_STATUS.PAUSED;
  match.pausedReason = req.body?.reason || '';
  await match.save();

  await cacheInvalidatePrefix('public:');
  await recordAuditLog({
    req,
    action: 'match.pause',
    resourceType: 'Match',
    resourceId: match._id,
    summary: `Paused match ${match.title}${match.pausedReason ? `: ${match.pausedReason}` : ''}`,
  });

  sendResponse(res, {
    message: 'Match paused.',
    data: { id: String(match._id), status: match.status, pausedReason: match.pausedReason },
  });
});

export const resumeMatch = asyncHandler(async (req, res) => {
  const match = req.resource;
  if (match.status !== MATCH_STATUS.PAUSED) {
    throw new ApiError(400, 'Only a paused match can be resumed.', 'INVALID_STATE');
  }
  match.status = MATCH_STATUS.LIVE;
  match.pausedReason = '';
  await match.save();

  await cacheInvalidatePrefix('public:');
  await recordAuditLog({
    req,
    action: 'match.resume',
    resourceType: 'Match',
    resourceId: match._id,
    summary: `Resumed match ${match.title}`,
  });

  sendResponse(res, {
    message: 'Match resumed.',
    data: { id: String(match._id), status: match.status },
  });
});

export const completeMatch = asyncHandler(async (req, res) => {
  const match = req.resource;
  if (![MATCH_STATUS.LIVE, MATCH_STATUS.PAUSED].includes(match.status)) {
    throw new ApiError(400, 'Only a live or paused match can be completed.', 'INVALID_STATE');
  }

  const { winnerTeamId, resultType, summary } = req.body;
  if (winnerTeamId) {
    const validTeams = [String(match.teamAId), String(match.teamBId)];
    if (!validTeams.includes(winnerTeamId)) {
      throw new ApiError(400, 'Winner team must participate in this match.', 'INVALID_WINNER');
    }
  }

  match.status = MATCH_STATUS.COMPLETED;
  match.pausedReason = '';
  match.result = {
    winnerTeamId: winnerTeamId || null,
    resultType,
    summary,
    completedAt: new Date(),
  };
  await match.save();

  await Innings.updateMany(
    { matchId: match._id, status: INNINGS_STATUS.IN_PROGRESS },
    { $set: { status: INNINGS_STATUS.COMPLETED, completedAt: new Date() } }
  );

  await cacheInvalidatePrefix('public:');
  await recordAuditLog({
    req,
    action: 'match.complete',
    resourceType: 'Match',
    resourceId: match._id,
    summary: `Completed match: ${summary}`,
  });

  sendResponse(res, {
    message: 'Match completed and final result published.',
    data: {
      id: String(match._id),
      status: match.status,
      result: match.result,
    },
  });
});

export const cancelMatch = asyncHandler(async (req, res) => {
  const match = req.resource;
  if ([MATCH_STATUS.COMPLETED, MATCH_STATUS.CANCELLED].includes(match.status)) {
    throw new ApiError(400, 'Match is already completed or cancelled.', 'INVALID_STATE');
  }

  match.status = MATCH_STATUS.CANCELLED;
  match.result = {
    winnerTeamId: null,
    resultType: 'cancelled',
    summary: req.body?.reason || 'Match cancelled',
    completedAt: new Date(),
  };
  await match.save();

  await cacheInvalidatePrefix('public:');
  await recordAuditLog({
    req,
    action: 'match.cancel',
    resourceType: 'Match',
    resourceId: match._id,
    summary: `Cancelled match ${match.title}`,
  });

  sendResponse(res, {
    message: 'Match cancelled.',
    data: { id: String(match._id), status: match.status },
  });
});
