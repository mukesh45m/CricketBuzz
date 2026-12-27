import mongoose from 'mongoose';
import { Match } from '../models/Match.model.js';
import { Innings } from '../models/Innings.model.js';
import { Delivery } from '../models/Delivery.model.js';
import { Commentary } from '../models/Commentary.model.js';
import { TeamPlayer } from '../models/TeamPlayer.model.js';
import { Player } from '../models/Player.model.js';
import {
  buildAutoCommentary,
  computeDeliveryMetrics,
  computeInningsState,
  formatOvers,
} from '../services/scoringEngine.service.js';
import { recordAuditLog } from '../services/audit.service.js';
import { cacheInvalidatePrefix } from '../services/cache.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/apiResponse.js';
import { INNINGS_STATUS, MATCH_STATUS } from '../utils/constants.js';

async function loadMatchPlayersMap(match) {
  const links = await TeamPlayer.find({
    teamId: { $in: [match.teamAId, match.teamBId] },
    isActive: true,
  })
    .populate('playerId', 'name role jerseyNumber isActive')
    .lean();

  const teamPlayers = {
    [String(match.teamAId)]: [],
    [String(match.teamBId)]: [],
  };
  const playersMap = new Map();

  for (const link of links) {
    if (!link.playerId || !link.playerId.isActive) continue;
    const pObj = {
      id: String(link.playerId._id),
      name: link.playerId.name,
      role: link.playerId.role,
      jerseyNumber: link.jerseyNumber ?? link.playerId.jerseyNumber ?? null,
      isCaptain: Boolean(link.isCaptain),
      isWicketkeeper: Boolean(link.isWicketkeeper),
    };
    playersMap.set(pObj.id, pObj);
    const tKey = String(link.teamId);
    if (teamPlayers[tKey]) teamPlayers[tKey].push(pObj);
  }

  return { playersMap, teamPlayers };
}

function getEligibleXI(match, teamId, teamPlayers) {
  const isTeamA = String(teamId) === String(match.teamAId);
  const xiIds = (isTeamA ? match.playingXI?.teamA : match.playingXI?.teamB)?.map(String) || [];
  const fullSquad = teamPlayers[String(teamId)] || [];
  if (xiIds.length > 0) {
    const idSet = new Set(xiIds);
    return fullSquad.filter((p) => idSet.has(p.id));
  }
  return fullSquad;
}

function getMaxWickets(match, battingTeamId, teamPlayers) {
  const battingSquad = getEligibleXI(match, battingTeamId, teamPlayers);
  return Math.min(10, Math.max(1, battingSquad.length - 1));
}

function computeResultFromSecondInnings(match, firstInnings, secondInnings, maxWickets) {
  const target = firstInnings.totalRuns + 1;
  if (secondInnings.totalRuns >= target) {
    const wicketsLeft = Math.max(1, maxWickets - secondInnings.wickets);
    return {
      winnerTeamId: secondInnings.battingTeamId,
      resultType: 'win_wickets',
      summary: `Won by ${wicketsLeft} wicket${wicketsLeft === 1 ? '' : 's'}`,
      completedAt: new Date(),
    };
  }
  if (secondInnings.totalRuns === firstInnings.totalRuns) {
    return {
      winnerTeamId: null,
      resultType: 'tie',
      summary: 'Match tied',
      completedAt: new Date(),
    };
  }
  const margin = firstInnings.totalRuns - secondInnings.totalRuns;
  return {
    winnerTeamId: firstInnings.battingTeamId,
    resultType: 'win_runs',
    summary: `Won by ${margin} run${margin === 1 ? '' : 's'}`,
    completedAt: new Date(),
  };
}

async function resolveTeamName(teamId) {
  const { Team } = await import('../models/Team.model.js');
  const team = await Team.findById(teamId).select('name shortName').lean();
  return team?.name || 'Team';
}

async function buildScoringStatePayload(matchId) {
  const match = await Match.findById(matchId)
    .populate([
      { path: 'teamAId', select: 'name shortName logoUrl accentColor' },
      { path: 'teamBId', select: 'name shortName logoUrl accentColor' },
    ])
    .lean();

  const rawMatch = {
    ...match,
    teamAId: match.teamAId._id,
    teamBId: match.teamBId._id,
  };

  const { playersMap, teamPlayers } = await loadMatchPlayersMap(rawMatch);
  const inningsList = await Innings.find({ matchId }).sort({ inningsNumber: 1 }).lean();
  const activeInnings =
    inningsList.find((i) => i.inningsNumber === match.currentInningsNumber) ||
    inningsList[inningsList.length - 1] ||
    null;

  let commentary = [];
  let recentDeliveries = [];
  let battingPlayers = [];
  let bowlingPlayers = [];
  let outPlayerIds = [];

  if (activeInnings) {
    battingPlayers = getEligibleXI(rawMatch, activeInnings.battingTeamId, teamPlayers);
    bowlingPlayers = getEligibleXI(rawMatch, activeInnings.bowlingTeamId, teamPlayers);
    outPlayerIds = (activeInnings.battingStats || [])
      .filter((b) => b.isOut)
      .map((b) => String(b.playerId));

    [commentary, recentDeliveries] = await Promise.all([
      Commentary.find({ inningsId: activeInnings._id, isUndone: false })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
      Delivery.find({ inningsId: activeInnings._id, isUndone: false })
        .sort({ sequence: -1 })
        .limit(12)
        .lean(),
    ]);
  }

  return {
    match: {
      id: String(match._id),
      title: match.title,
      seriesName: match.seriesName,
      format: match.format,
      oversPerInnings: match.oversPerInnings,
      venue: match.venue,
      status: match.status,
      currentInningsNumber: match.currentInningsNumber,
      target: match.target,
      result: match.result?.summary
        ? {
            winnerTeamId: match.result.winnerTeamId ? String(match.result.winnerTeamId) : null,
            resultType: match.result.resultType,
            summary: match.result.summary,
          }
        : null,
      teamA: {
        id: String(match.teamAId._id),
        name: match.teamAId.name,
        shortName: match.teamAId.shortName,
        logoUrl: match.teamAId.logoUrl || '',
        accentColor: match.teamAId.accentColor || '#00E676',
      },
      teamB: {
        id: String(match.teamBId._id),
        name: match.teamBId.name,
        shortName: match.teamBId.shortName,
        logoUrl: match.teamBId.logoUrl || '',
        accentColor: match.teamBId.accentColor || '#00E676',
      },
    },
    inningsSummary: inningsList.map((i) => ({
      inningsNumber: i.inningsNumber,
      battingTeamId: String(i.battingTeamId),
      bowlingTeamId: String(i.bowlingTeamId),
      status: i.status,
      totalRuns: i.totalRuns,
      wickets: i.wickets,
      overs: i.overs,
      target: i.target,
    })),
    activeInnings: activeInnings
      ? {
          id: String(activeInnings._id),
          inningsNumber: activeInnings.inningsNumber,
          battingTeamId: String(activeInnings.battingTeamId),
          bowlingTeamId: String(activeInnings.bowlingTeamId),
          status: activeInnings.status,
          strikerId: activeInnings.strikerId ? String(activeInnings.strikerId) : null,
          nonStrikerId: activeInnings.nonStrikerId ? String(activeInnings.nonStrikerId) : null,
          currentBowlerId: activeInnings.currentBowlerId
            ? String(activeInnings.currentBowlerId)
            : null,
          previousBowlerId: activeInnings.previousBowlerId
            ? String(activeInnings.previousBowlerId)
            : null,
          totalRuns: activeInnings.totalRuns,
          wickets: activeInnings.wickets,
          legalBalls: activeInnings.legalBalls,
          overs: activeInnings.overs,
          maxOvers: activeInnings.maxOvers,
          target: activeInnings.target,
          runRate: activeInnings.runRate,
          requiredRunRate: activeInnings.requiredRunRate,
          extras: activeInnings.extras,
          battingStats: (activeInnings.battingStats || []).map((b) => ({
            ...b,
            playerId: String(b.playerId),
          })),
          bowlingStats: (activeInnings.bowlingStats || []).map((b) => ({
            ...b,
            playerId: String(b.playerId),
          })),
          fallOfWickets: (activeInnings.fallOfWickets || []).map((f) => ({
            ...f,
            playerId: String(f.playerId),
          })),
          partnerships: (activeInnings.partnerships || []).map((p) => ({
            ...p,
            batterOneId: String(p.batterOneId),
            batterTwoId: String(p.batterTwoId),
          })),
          recentBalls: activeInnings.recentBalls || [],
          canUndo: activeInnings.lastSequence > 0,
        }
      : null,
    battingPlayers,
    bowlingPlayers,
    outPlayerIds,
    recentDeliveries: recentDeliveries.map((d) => ({
      id: String(d._id),
      sequence: d.sequence,
      overLabel: d.overLabel,
      badgeLabel: d.badgeLabel,
      totalRuns: d.totalRuns,
      isLegal: d.isLegal,
      extraType: d.extraType,
      isWicket: Boolean(d.wicket?.isWicket),
    })),
    commentary: commentary.map((c) => ({
      id: String(c._id),
      overLabel: c.overLabel,
      type: c.type,
      badgeLabel: c.badgeLabel,
      text: c.text,
      createdAt: c.createdAt,
    })),
    playersLookupSize: playersMap.size,
  };
}

export const getScoringState = asyncHandler(async (req, res) => {
  const payload = await buildScoringStatePayload(req.resource._id);
  sendResponse(res, {
    message: 'Scoring state retrieved.',
    data: payload,
  });
});

export const updateActivePlayers = asyncHandler(async (req, res) => {
  const match = req.resource;
  if (![MATCH_STATUS.LIVE, MATCH_STATUS.PAUSED].includes(match.status)) {
    throw new ApiError(400, 'Active players can only be updated during a live match.', 'INVALID_STATE');
  }

  const innings = await Innings.findOne({
    matchId: match._id,
    inningsNumber: match.currentInningsNumber,
  });
  if (!innings || innings.status !== INNINGS_STATUS.IN_PROGRESS) {
    throw new ApiError(400, 'No active innings in progress.', 'NO_ACTIVE_INNINGS');
  }

  const { teamPlayers } = await loadMatchPlayersMap(match);
  const battingIds = new Set(getEligibleXI(match, innings.battingTeamId, teamPlayers).map((p) => p.id));
  const bowlingIds = new Set(getEligibleXI(match, innings.bowlingTeamId, teamPlayers).map((p) => p.id));
  const outIds = new Set(
    (innings.battingStats || []).filter((b) => b.isOut).map((b) => String(b.playerId))
  );

  const nextStriker = req.body.strikerId ?? (innings.strikerId ? String(innings.strikerId) : null);
  const nextNonStriker =
    req.body.nonStrikerId ?? (innings.nonStrikerId ? String(innings.nonStrikerId) : null);
  const nextBowler =
    req.body.bowlerId ?? (innings.currentBowlerId ? String(innings.currentBowlerId) : null);

  if (req.body.strikerId) {
    if (!battingIds.has(req.body.strikerId)) {
      throw new ApiError(400, 'Striker must belong to the batting Playing XI.', 'INVALID_PLAYER');
    }
    if (outIds.has(req.body.strikerId)) {
      throw new ApiError(400, 'Dismissed batter cannot return to bat.', 'PLAYER_OUT');
    }
  }
  if (req.body.nonStrikerId) {
    if (!battingIds.has(req.body.nonStrikerId)) {
      throw new ApiError(400, 'Non-striker must belong to the batting Playing XI.', 'INVALID_PLAYER');
    }
    if (outIds.has(req.body.nonStrikerId)) {
      throw new ApiError(400, 'Dismissed batter cannot return to bat.', 'PLAYER_OUT');
    }
  }
  if (nextStriker && nextNonStriker && nextStriker === nextNonStriker) {
    throw new ApiError(400, 'Striker and non-striker must be different players.', 'INVALID_PLAYER');
  }
  if (req.body.bowlerId && !bowlingIds.has(req.body.bowlerId)) {
    throw new ApiError(400, 'Bowler must belong to the bowling Playing XI.', 'INVALID_PLAYER');
  }

  innings.strikerId = nextStriker;
  innings.nonStrikerId = nextNonStriker;
  innings.currentBowlerId = nextBowler;
  await innings.save();

  const state = await buildScoringStatePayload(match._id);
  sendResponse(res, {
    message: 'Active players updated.',
    data: state,
  });
});

export const recordDelivery = asyncHandler(async (req, res) => {
  const match = req.resource;
  if (match.status !== MATCH_STATUS.LIVE) {
    throw new ApiError(400, 'Deliveries can only be recorded while the match is live.', 'MATCH_NOT_LIVE');
  }

  const { playersMap, teamPlayers } = await loadMatchPlayersMap(match);
  const session = await mongoose.startSession();
  let createdDelivery;
  let createdCommentary;
  let computed;
  let inningsNumber;
  let matchCompleted = false;

  try {
    await session.withTransaction(async () => {
      const freshMatch = await Match.findById(match._id).session(session);
      if (freshMatch.status !== MATCH_STATUS.LIVE) {
        throw new ApiError(400, 'Match is not live.', 'MATCH_NOT_LIVE');
      }

      const innings = await Innings.findOne({
        matchId: freshMatch._id,
        inningsNumber: freshMatch.currentInningsNumber,
      }).session(session);

      if (!innings || innings.status !== INNINGS_STATUS.IN_PROGRESS) {
        throw new ApiError(400, 'Current innings is not in progress.', 'INNINGS_COMPLETE');
      }
      inningsNumber = innings.inningsNumber;

      const strikerId = req.body.strikerId || (innings.strikerId ? String(innings.strikerId) : null);
      const nonStrikerId =
        req.body.nonStrikerId || (innings.nonStrikerId ? String(innings.nonStrikerId) : null);
      const bowlerId =
        req.body.bowlerId || (innings.currentBowlerId ? String(innings.currentBowlerId) : null);

      if (!strikerId || !nonStrikerId || !bowlerId) {
        throw new ApiError(
          400,
          'Select striker, non-striker, and bowler before recording a delivery.',
          'MISSING_ACTIVE_PLAYERS'
        );
      }
      if (strikerId === nonStrikerId) {
        throw new ApiError(400, 'Striker and non-striker must be different players.', 'INVALID_PLAYER');
      }

      const battingSet = new Set(getEligibleXI(freshMatch, innings.battingTeamId, teamPlayers).map((p) => p.id));
      const bowlingSet = new Set(getEligibleXI(freshMatch, innings.bowlingTeamId, teamPlayers).map((p) => p.id));
      if (!battingSet.has(strikerId) || !battingSet.has(nonStrikerId)) {
        throw new ApiError(400, 'Batters must belong to the batting Playing XI.', 'INVALID_PLAYER');
      }
      if (!bowlingSet.has(bowlerId)) {
        throw new ApiError(400, 'Bowler must belong to the bowling Playing XI.', 'INVALID_PLAYER');
      }

      const existingDeliveries = await Delivery.find({
        inningsId: innings._id,
        isUndone: false,
      })
        .sort({ sequence: 1 })
        .session(session)
        .lean();

      const metrics = computeDeliveryMetrics(req.body);
      const sequence =
        existingDeliveries.length > 0
          ? existingDeliveries[existingDeliveries.length - 1].sequence + 1
          : 1;

      const preLegalBalls = innings.legalBalls || 0;
      const postLegalBalls = metrics.isLegal ? preLegalBalls + 1 : preLegalBalls;
      const overNumber = Math.floor(preLegalBalls / 6);
      const ballInOver = metrics.isLegal ? ((postLegalBalls - 1) % 6) + 1 : (preLegalBalls % 6);
      const overLabel = metrics.isLegal
        ? formatOvers(postLegalBalls)
        : `${overNumber}.${preLegalBalls % 6}${metrics.badgeLabel}`;

      const dismissedPlayerId = req.body.wicket?.isWicket
        ? req.body.wicket.dismissedPlayerId || strikerId
        : null;

      if (dismissedPlayerId && ![strikerId, nonStrikerId].includes(dismissedPlayerId)) {
        throw new ApiError(
          400,
          'Dismissed player must be either the striker or non-striker.',
          'INVALID_DISMISSED_PLAYER'
        );
      }

      const [deliveryDoc] = await Delivery.create(
        [
          {
            matchId: freshMatch._id,
            inningsId: innings._id,
            sequence,
            overNumber,
            ballInOver,
            overLabel,
            isLegal: metrics.isLegal,
            strikerId,
            nonStrikerId,
            bowlerId,
            runsOffBat: req.body.runsOffBat,
            extraType: req.body.extraType,
            extraRuns: req.body.extraRuns,
            penaltyRuns: metrics.penaltyAdd,
            totalRuns: metrics.totalRuns,
            wicket: {
              isWicket: Boolean(req.body.wicket?.isWicket),
              dismissalType: req.body.wicket?.isWicket ? req.body.wicket.dismissalType : null,
              dismissedPlayerId,
              fielderId: req.body.wicket?.fielderId || null,
              crossedOnDismissal: Boolean(req.body.wicket?.crossedOnDismissal),
            },
            badgeLabel: metrics.badgeLabel,
            recordedBy: req.user._id,
          },
        ],
        { session }
      );
      createdDelivery = deliveryDoc;

      const maxWickets = getMaxWickets(freshMatch, innings.battingTeamId, teamPlayers);
      const allActive = [...existingDeliveries, deliveryDoc.toObject()];
      computed = computeInningsState({
        deliveries: allActive,
        playersMap,
        maxOvers: innings.maxOvers,
        maxWickets,
        target: innings.target,
      });

      Object.assign(innings, {
        status: computed.status,
        totalRuns: computed.totalRuns,
        wickets: computed.wickets,
        legalBalls: computed.legalBalls,
        overs: computed.overs,
        runRate: computed.runRate,
        requiredRunRate: computed.requiredRunRate,
        extras: computed.extras,
        battingStats: computed.battingStats,
        bowlingStats: computed.bowlingStats,
        fallOfWickets: computed.fallOfWickets,
        partnerships: computed.partnerships,
        recentBalls: computed.recentBalls,
        strikerId: computed.strikerId,
        nonStrikerId: computed.nonStrikerId,
        currentBowlerId: computed.currentBowlerId,
        previousBowlerId: computed.previousBowlerId,
        lastSequence: computed.lastSequence,
        completedAt: computed.status === INNINGS_STATUS.COMPLETED ? new Date() : null,
      });
      await innings.save({ session });

      const strikerName = playersMap.get(strikerId)?.name || 'Batter';
      const bowlerName = playersMap.get(bowlerId)?.name || 'Bowler';
      const fielderName = req.body.wicket?.fielderId
        ? playersMap.get(req.body.wicket.fielderId)?.name || (await Player.findById(req.body.wicket.fielderId).select('name').lean())?.name
        : null;
      const dismissedName = dismissedPlayerId ? playersMap.get(dismissedPlayerId)?.name : null;

      const commentText =
        req.body.commentaryText?.trim() ||
        buildAutoCommentary({
          delivery: deliveryDoc,
          strikerName,
          bowlerName,
          fielderName,
          dismissedName,
        });

      const commentType = req.body.wicket?.isWicket
        ? 'wicket'
        : req.body.runsOffBat >= 4
          ? 'boundary'
          : req.body.extraType !== 'none'
            ? 'extra'
            : 'ball';

      const [commentDoc] = await Commentary.create(
        [
          {
            matchId: freshMatch._id,
            inningsId: innings._id,
            deliveryId: deliveryDoc._id,
            sequence,
            overLabel,
            type: commentType,
            badgeLabel: metrics.badgeLabel,
            text: commentText,
            createdBy: req.user._id,
          },
        ],
        { session }
      );
      createdCommentary = commentDoc;

      // Auto-complete match if second innings finished
      if (computed.status === INNINGS_STATUS.COMPLETED && innings.inningsNumber === 2) {
        const firstInnings = await Innings.findOne({
          matchId: freshMatch._id,
          inningsNumber: 1,
        }).session(session);

        if (firstInnings) {
          const resultObj = computeResultFromSecondInnings(
            freshMatch,
            firstInnings,
            innings,
            maxWickets
          );
          if (resultObj.winnerTeamId) {
            const winnerName = await resolveTeamName(resultObj.winnerTeamId);
            resultObj.summary = `${winnerName} ${resultObj.summary.toLowerCase()}`;
          }
          freshMatch.status = MATCH_STATUS.COMPLETED;
          freshMatch.result = resultObj;
          await freshMatch.save({ session });
          matchCompleted = true;
        }
      }
    });
  } finally {
    await session.endSession();
  }

  await cacheInvalidatePrefix('public:');
  await recordAuditLog({
    req,
    action: 'scoring.delivery',
    resourceType: 'Delivery',
    resourceId: createdDelivery._id,
    summary: `Innings ${inningsNumber} ${createdDelivery.overLabel}: ${createdDelivery.badgeLabel}`,
  });

  const state = await buildScoringStatePayload(match._id);

  // Real-time broadcast hook (connected in Phase 8)
  if (typeof req.app.get('emitMatchEvent') === 'function') {
    const emit = req.app.get('emitMatchEvent');
    emit(String(match._id), 'score:update', state);
    emit(String(match._id), 'commentary:new', {
      id: String(createdCommentary._id),
      overLabel: createdCommentary.overLabel,
      type: createdCommentary.type,
      badgeLabel: createdCommentary.badgeLabel,
      text: createdCommentary.text,
      createdAt: createdCommentary.createdAt,
    });
    if (createdDelivery.wicket?.isWicket) {
      emit(String(match._id), 'wicket:fall', {
        inningsNumber,
        score: computed.totalRuns,
        wickets: computed.wickets,
        overLabel: createdDelivery.overLabel,
      });
    }
    if (computed.status === INNINGS_STATUS.COMPLETED) {
      emit(String(match._id), 'innings:complete', {
        inningsNumber,
        totalRuns: computed.totalRuns,
        wickets: computed.wickets,
        overs: computed.overs,
      });
    }
    if (matchCompleted) {
      emit(String(match._id), 'match:complete', {
        matchId: String(match._id),
        result: state.match.result,
      });
    }
  }

  sendResponse(res, {
    statusCode: 201,
    message: 'Delivery recorded.',
    data: state,
  });
});

export const undoLastDelivery = asyncHandler(async (req, res) => {
  const match = req.resource;
  if (![MATCH_STATUS.LIVE, MATCH_STATUS.PAUSED, MATCH_STATUS.COMPLETED].includes(match.status)) {
    throw new ApiError(400, 'Nothing to undo for this match state.', 'INVALID_STATE');
  }

  const { playersMap, teamPlayers } = await loadMatchPlayersMap(match);
  const session = await mongoose.startSession();
  let undoneDelivery;

  try {
    await session.withTransaction(async () => {
      const freshMatch = await Match.findById(match._id).session(session);
      const innings = await Innings.findOne({
        matchId: freshMatch._id,
        inningsNumber: freshMatch.currentInningsNumber,
      }).session(session);

      if (!innings) {
        throw new ApiError(404, 'No innings found for this match.', 'NOT_FOUND');
      }

      const lastDelivery = await Delivery.findOne({
        inningsId: innings._id,
        isUndone: false,
      })
        .sort({ sequence: -1 })
        .session(session);

      if (!lastDelivery) {
        throw new ApiError(400, 'No recorded deliveries left to undo in this innings.', 'NOTHING_TO_UNDO');
      }

      lastDelivery.isUndone = true;
      lastDelivery.undoneAt = new Date();
      lastDelivery.undoneBy = req.user._id;
      await lastDelivery.save({ session });
      undoneDelivery = lastDelivery;

      await Commentary.updateMany(
        { deliveryId: lastDelivery._id },
        { $set: { isUndone: true } },
        { session }
      );

      const remaining = await Delivery.find({
        inningsId: innings._id,
        isUndone: false,
      })
        .sort({ sequence: 1 })
        .session(session)
        .lean();

      const maxWickets = getMaxWickets(freshMatch, innings.battingTeamId, teamPlayers);
      const computed = computeInningsState({
        deliveries: remaining,
        playersMap,
        maxOvers: innings.maxOvers,
        maxWickets,
        target: innings.target,
        fallbackStrikerId: lastDelivery.strikerId,
        fallbackNonStrikerId: lastDelivery.nonStrikerId,
        fallbackBowlerId: lastDelivery.bowlerId,
      });

      Object.assign(innings, {
        status: INNINGS_STATUS.IN_PROGRESS,
        totalRuns: computed.totalRuns,
        wickets: computed.wickets,
        legalBalls: computed.legalBalls,
        overs: computed.overs,
        runRate: computed.runRate,
        requiredRunRate: computed.requiredRunRate,
        extras: computed.extras,
        battingStats: computed.battingStats,
        bowlingStats: computed.bowlingStats,
        fallOfWickets: computed.fallOfWickets,
        partnerships: computed.partnerships,
        recentBalls: computed.recentBalls,
        strikerId: remaining.length ? lastDelivery.strikerId : lastDelivery.strikerId,
        nonStrikerId: remaining.length ? lastDelivery.nonStrikerId : lastDelivery.nonStrikerId,
        currentBowlerId: lastDelivery.bowlerId,
        previousBowlerId: computed.previousBowlerId,
        lastSequence: computed.lastSequence,
        completedAt: null,
      });
      await innings.save({ session });

      if (freshMatch.status === MATCH_STATUS.COMPLETED) {
        freshMatch.status = MATCH_STATUS.LIVE;
        freshMatch.result = {
          winnerTeamId: null,
          resultType: null,
          summary: '',
          completedAt: null,
        };
        await freshMatch.save({ session });
      }
    });
  } finally {
    await session.endSession();
  }

  await cacheInvalidatePrefix('public:');
  await recordAuditLog({
    req,
    action: 'scoring.undo',
    resourceType: 'Delivery',
    resourceId: undoneDelivery._id,
    summary: `Undid delivery ${undoneDelivery.overLabel} (${undoneDelivery.badgeLabel})`,
  });

  const state = await buildScoringStatePayload(match._id);
  if (typeof req.app.get('emitMatchEvent') === 'function') {
    req.app.get('emitMatchEvent')(String(match._id), 'score:update', state);
  }

  sendResponse(res, {
    message: `Undid delivery ${undoneDelivery.overLabel}.`,
    data: state,
  });
});

export const startSecondInnings = asyncHandler(async (req, res) => {
  const match = req.resource;
  if (match.status !== MATCH_STATUS.LIVE) {
    throw new ApiError(400, 'Match must be live to start the second innings.', 'INVALID_STATE');
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const freshMatch = await Match.findById(match._id).session(session);
      if (freshMatch.currentInningsNumber !== 1) {
        throw new ApiError(400, 'Second innings has already started.', 'INVALID_STATE');
      }

      const firstInnings = await Innings.findOne({
        matchId: freshMatch._id,
        inningsNumber: 1,
      }).session(session);

      if (!firstInnings) {
        throw new ApiError(404, 'First innings not found.', 'NOT_FOUND');
      }

      if (firstInnings.status !== INNINGS_STATUS.COMPLETED) {
        firstInnings.status = INNINGS_STATUS.COMPLETED;
        firstInnings.completedAt = new Date();
        await firstInnings.save({ session });
      }

      const target = firstInnings.totalRuns + 1;
      await Innings.create(
        [
          {
            matchId: freshMatch._id,
            inningsNumber: 2,
            battingTeamId: firstInnings.bowlingTeamId,
            bowlingTeamId: firstInnings.battingTeamId,
            status: INNINGS_STATUS.IN_PROGRESS,
            strikerId: req.body?.strikerId || null,
            nonStrikerId: req.body?.nonStrikerId || null,
            currentBowlerId: req.body?.bowlerId || null,
            maxOvers: freshMatch.oversPerInnings,
            target,
          },
        ],
        { session }
      );

      freshMatch.currentInningsNumber = 2;
      freshMatch.target = target;
      await freshMatch.save({ session });
    });
  } finally {
    await session.endSession();
  }

  await cacheInvalidatePrefix('public:');
  await recordAuditLog({
    req,
    action: 'scoring.start_second_innings',
    resourceType: 'Match',
    resourceId: match._id,
    summary: `Started second innings`,
  });

  const state = await buildScoringStatePayload(match._id);
  if (typeof req.app.get('emitMatchEvent') === 'function') {
    req.app.get('emitMatchEvent')(String(match._id), 'score:update', state);
  }

  sendResponse(res, {
    statusCode: 201,
    message: 'Second innings started.',
    data: state,
  });
});

export const addManualCommentary = asyncHandler(async (req, res) => {
  const match = req.resource;
  const innings = await Innings.findOne({
    matchId: match._id,
    inningsNumber: match.currentInningsNumber || 1,
  }).lean();

  if (!innings) {
    throw new ApiError(400, 'Start the match before adding commentary.', 'NO_ACTIVE_INNINGS');
  }

  const comment = await Commentary.create({
    matchId: match._id,
    inningsId: innings._id,
    overLabel: innings.overs || '0.0',
    type: req.body.type || 'manual',
    badgeLabel: req.body.type === 'milestone' ? 'INFO' : '',
    text: req.body.text,
    createdBy: req.user._id,
  });

  const serialized = {
    id: String(comment._id),
    overLabel: comment.overLabel,
    type: comment.type,
    badgeLabel: comment.badgeLabel,
    text: comment.text,
    createdAt: comment.createdAt,
  };

  if (typeof req.app.get('emitMatchEvent') === 'function') {
    req.app.get('emitMatchEvent')(String(match._id), 'commentary:new', serialized);
  }

  sendResponse(res, {
    statusCode: 201,
    message: 'Commentary posted.',
    data: serialized,
  });
});
