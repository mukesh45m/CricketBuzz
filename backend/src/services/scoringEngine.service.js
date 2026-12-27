import { INNINGS_STATUS } from '../utils/constants.js';

const BOWLER_WICKET_TYPES = new Set(['bowled', 'caught', 'lbw', 'stumped', 'hit_wicket']);

export function formatOvers(legalBalls) {
  const completed = Math.floor(legalBalls / 6);
  const rem = legalBalls % 6;
  return `${completed}.${rem}`;
}

export function computeDeliveryMetrics(input) {
  const runsOffBat = Number(input.runsOffBat || 0);
  const extraType = input.extraType || 'none';
  const extraRuns = Number(input.extraRuns || 0);
  const penaltyRuns = Number(input.penaltyRuns || 0);
  const isWicket = Boolean(input.wicket?.isWicket);

  let isLegal = true;
  let totalRuns = 0;
  let bowlerRuns = 0;
  let batRuns = 0;
  let batterBall = 1;
  let wideAdd = 0;
  let noBallAdd = 0;
  let byeAdd = 0;
  let legByeAdd = 0;
  let penaltyAdd = penaltyRuns;
  let rotateRuns = 0;
  let badgeLabel = '0';

  if (extraType === 'wide') {
    isLegal = false;
    batterBall = 0;
    wideAdd = 1 + extraRuns;
    totalRuns = wideAdd + penaltyRuns;
    bowlerRuns = wideAdd;
    rotateRuns = extraRuns;
    badgeLabel = extraRuns > 0 ? `${wideAdd}wd` : 'Wd';
  } else if (extraType === 'no_ball') {
    isLegal = false;
    batterBall = 1;
    batRuns = runsOffBat;
    noBallAdd = 1;
    // Extra runs on a no-ball besides bat runs are treated as byes if specified
    byeAdd = extraRuns;
    totalRuns = 1 + runsOffBat + extraRuns + penaltyRuns;
    bowlerRuns = 1 + runsOffBat;
    rotateRuns = runsOffBat + extraRuns;
    badgeLabel = runsOffBat > 0 ? `${runsOffBat}nb` : 'Nb';
  } else if (extraType === 'bye') {
    isLegal = true;
    batterBall = 1;
    byeAdd = extraRuns;
    totalRuns = extraRuns + penaltyRuns;
    bowlerRuns = 0;
    rotateRuns = extraRuns;
    badgeLabel = `${extraRuns}b`;
  } else if (extraType === 'leg_bye') {
    isLegal = true;
    batterBall = 1;
    legByeAdd = extraRuns;
    totalRuns = extraRuns + penaltyRuns;
    bowlerRuns = 0;
    rotateRuns = extraRuns;
    badgeLabel = `${extraRuns}lb`;
  } else if (extraType === 'penalty') {
    isLegal = false;
    batterBall = 0;
    const pen = penaltyRuns || extraRuns || 5;
    penaltyAdd = pen;
    totalRuns = pen;
    bowlerRuns = 0;
    rotateRuns = 0;
    badgeLabel = `${pen}p`;
  } else {
    isLegal = true;
    batterBall = 1;
    batRuns = runsOffBat;
    totalRuns = runsOffBat + penaltyRuns;
    bowlerRuns = runsOffBat;
    rotateRuns = runsOffBat;
    badgeLabel = String(runsOffBat);
  }

  if (isWicket) {
    badgeLabel = badgeLabel === '0' ? 'W' : `W+${badgeLabel}`;
  }

  return {
    isLegal,
    totalRuns,
    bowlerRuns,
    batRuns,
    batterBall,
    wideAdd,
    noBallAdd,
    byeAdd,
    legByeAdd,
    penaltyAdd,
    rotateRuns,
    badgeLabel,
  };
}

export function formatDismissalText(wicket, bowlerName, fielderName) {
  if (!wicket?.isWicket) return 'not out';
  const type = wicket.dismissalType;
  switch (type) {
    case 'bowled':
      return `b ${bowlerName}`;
    case 'caught':
      return fielderName ? `c ${fielderName} b ${bowlerName}` : `c & b ${bowlerName}`;
    case 'lbw':
      return `lbw b ${bowlerName}`;
    case 'stumped':
      return fielderName ? `st ${fielderName} b ${bowlerName}` : `st b ${bowlerName}`;
    case 'hit_wicket':
      return `hit wicket b ${bowlerName}`;
    case 'run_out':
      return fielderName ? `run out (${fielderName})` : 'run out';
    case 'retired_out':
      return 'retired out';
    case 'obstructing_field':
      return 'obstructing the field';
    case 'hit_twice':
      return 'hit the ball twice';
    case 'timed_out':
      return 'timed out';
    default:
      return 'out';
  }
}

export function buildAutoCommentary({ delivery, strikerName, bowlerName, fielderName, dismissedName }) {
  const { overLabel, runsOffBat, extraType, extraRuns, penaltyRuns, wicket } = delivery;
  if (wicket?.isWicket) {
    const dism = formatDismissalText(wicket, bowlerName, fielderName);
    return `WICKET! ${overLabel}: ${dismissedName || strikerName} is out (${dism})!`;
  }
  if (extraType === 'wide') {
    return `${overLabel}: ${bowlerName} bowls wide${extraRuns > 0 ? `, ${1 + extraRuns} wides added.` : '.'}`;
  }
  if (extraType === 'no_ball') {
    return `${overLabel}: NO BALL from ${bowlerName}!${runsOffBat > 0 ? ` ${strikerName} scores ${runsOffBat} off it.` : ''}`;
  }
  if (extraType === 'bye') {
    return `${overLabel}: ${extraRuns} bye(s) taken by ${strikerName}.`;
  }
  if (extraType === 'leg_bye') {
    return `${overLabel}: ${extraRuns} leg-bye(s) off ${strikerName}.`;
  }
  if (extraType === 'penalty') {
    return `${overLabel}: ${penaltyRuns || extraRuns || 5} penalty runs awarded to the batting side.`;
  }
  if (runsOffBat === 6) {
    return `SIX! ${overLabel}: ${strikerName} launches ${bowlerName} over the ropes!`;
  }
  if (runsOffBat === 4) {
    return `FOUR! ${overLabel}: ${strikerName} finds the boundary off ${bowlerName}!`;
  }
  if (runsOffBat === 0) {
    return `${overLabel}: ${bowlerName} to ${strikerName}, no run.`;
  }
  return `${overLabel}: ${bowlerName} to ${strikerName}, ${runsOffBat} run${runsOffBat > 1 ? 's' : ''}.`;
}

/**
 * Pure deterministic replay of active (non-undone) deliveries for an innings.
 * Guarantees zero drift on both delivery recording and undo rollback.
 */
export function computeInningsState({
  deliveries,
  playersMap,
  maxOvers,
  maxWickets = 10,
  target = null,
  fallbackStrikerId = null,
  fallbackNonStrikerId = null,
  fallbackBowlerId = null,
}) {
  const getName = (id) => {
    if (!id) return 'Unknown';
    return playersMap.get(String(id))?.name || 'Unknown';
  };

  let totalRuns = 0;
  let wickets = 0;
  let legalBalls = 0;

  const extras = { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalties: 0, total: 0 };
  const batters = new Map();
  const bowlers = new Map();
  const fallOfWickets = [];
  const partnerships = [];
  const recentBalls = [];

  let battingOrderCounter = 0;
  const ensureBatter = (id) => {
    const key = String(id);
    if (!batters.has(key)) {
      battingOrderCounter += 1;
      batters.set(key, {
        playerId: key,
        name: getName(key),
        battingOrder: battingOrderCounter,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        strikeRate: 0,
        isOut: false,
        dismissalText: 'not out',
        dismissalType: null,
        bowlerId: null,
        fielderId: null,
      });
    }
    return batters.get(key);
  };

  const ensureBowler = (id) => {
    const key = String(id);
    if (!bowlers.has(key)) {
      bowlers.set(key, {
        playerId: key,
        name: getName(key),
        legalBalls: 0,
        overs: '0.0',
        maidens: 0,
        runs: 0,
        wickets: 0,
        economy: 0,
        wides: 0,
        noBalls: 0,
      });
    }
    return bowlers.get(key);
  };

  let currentStrikerId = fallbackStrikerId ? String(fallbackStrikerId) : null;
  let currentNonStrikerId = fallbackNonStrikerId ? String(fallbackNonStrikerId) : null;
  let currentBowlerId = fallbackBowlerId ? String(fallbackBowlerId) : null;
  let previousBowlerId = null;

  let overBowlerRuns = 0;
  let currentPartnership = null;
  let awaitingNewBatter = false;
  let overJustCompleted = false;

  const activeDeliveries = deliveries.filter((d) => !d.isUndone);

  for (const d of activeDeliveries) {
    const metrics = computeDeliveryMetrics(d);
    const sId = String(d.strikerId);
    const nsId = String(d.nonStrikerId);
    const bId = String(d.bowlerId);

    currentStrikerId = sId;
    currentNonStrikerId = nsId;
    currentBowlerId = bId;
    awaitingNewBatter = false;
    overJustCompleted = false;

    const striker = ensureBatter(sId);
    ensureBatter(nsId);
    const bowler = ensureBowler(bId);

    // Ensure partnership matches current pair
    if (
      !currentPartnership ||
      !currentPartnership.isActive ||
      ![currentPartnership.batterOneId, currentPartnership.batterTwoId].includes(sId) ||
      ![currentPartnership.batterOneId, currentPartnership.batterTwoId].includes(nsId)
    ) {
      currentPartnership = {
        wicketNumber: wickets + 1,
        batterOneId: sId,
        batterOneName: getName(sId),
        batterTwoId: nsId,
        batterTwoName: getName(nsId),
        runs: 0,
        balls: 0,
        batterOneRuns: 0,
        batterTwoRuns: 0,
        isActive: true,
      };
      partnerships.push(currentPartnership);
    }

    // Apply runs & extras
    totalRuns += metrics.totalRuns;
    extras.wides += metrics.wideAdd;
    extras.noBalls += metrics.noBallAdd;
    extras.byes += metrics.byeAdd;
    extras.legByes += metrics.legByeAdd;
    extras.penalties += metrics.penaltyAdd;
    extras.total = extras.wides + extras.noBalls + extras.byes + extras.legByes + extras.penalties;

    striker.runs += metrics.batRuns;
    striker.balls += metrics.batterBall;
    if (metrics.batRuns === 4) striker.fours += 1;
    if (metrics.batRuns === 6) striker.sixes += 1;

    bowler.runs += metrics.bowlerRuns;
    overBowlerRuns += metrics.bowlerRuns;
    if (metrics.wideAdd > 0) bowler.wides += 1;
    if (metrics.noBallAdd > 0) bowler.noBalls += 1;

    currentPartnership.runs += metrics.totalRuns;
    if (metrics.isLegal) {
      currentPartnership.balls += 1;
    }
    if (currentPartnership.batterOneId === sId) {
      currentPartnership.batterOneRuns += metrics.batRuns;
    } else {
      currentPartnership.batterTwoRuns += metrics.batRuns;
    }

    if (metrics.isLegal) {
      legalBalls += 1;
      bowler.legalBalls += 1;
    }

    recentBalls.push(metrics.badgeLabel);
    if (recentBalls.length > 18) recentBalls.shift();

    // Handle wicket
    if (d.wicket?.isWicket) {
      const dismissedId = String(d.wicket.dismissedPlayerId || sId);
      const dismissedBatter = ensureBatter(dismissedId);
      const fielderName = d.wicket.fielderId ? getName(d.wicket.fielderId) : null;
      const bowlerName = getName(bId);

      dismissedBatter.isOut = true;
      dismissedBatter.dismissalType = d.wicket.dismissalType;
      dismissedBatter.dismissalText = formatDismissalText(d.wicket, bowlerName, fielderName);
      dismissedBatter.bowlerId = BOWLER_WICKET_TYPES.has(d.wicket.dismissalType) ? bId : null;
      dismissedBatter.fielderId = d.wicket.fielderId ? String(d.wicket.fielderId) : null;

      if (BOWLER_WICKET_TYPES.has(d.wicket.dismissalType)) {
        bowler.wickets += 1;
      }

      wickets += 1;
      fallOfWickets.push({
        wicketNumber: wickets,
        score: totalRuns,
        overLabel: formatOvers(legalBalls),
        playerId: dismissedId,
        playerName: dismissedBatter.name,
      });

      currentPartnership.isActive = false;
      awaitingNewBatter = true;

      if (dismissedId === currentStrikerId) {
        currentStrikerId = null;
      } else if (dismissedId === currentNonStrikerId) {
        currentNonStrikerId = null;
      }
    }

    // Rotate strike for odd runs
    if (metrics.rotateRuns % 2 === 1 && (!d.wicket?.isWicket || d.wicket.crossedOnDismissal)) {
      const tmp = currentStrikerId;
      currentStrikerId = currentNonStrikerId;
      currentNonStrikerId = tmp;
    }

    // Over completion
    if (metrics.isLegal && legalBalls > 0 && legalBalls % 6 === 0) {
      if (overBowlerRuns === 0) {
        bowler.maidens += 1;
      }
      overBowlerRuns = 0;

      const tmp = currentStrikerId;
      currentStrikerId = currentNonStrikerId;
      currentNonStrikerId = tmp;

      previousBowlerId = bId;
      currentBowlerId = null;
      overJustCompleted = true;
    }
  }

  // Finalize derived rates
  const battingStats = Array.from(batters.values())
    .sort((a, b) => a.battingOrder - b.battingOrder)
    .map((b) => ({
      ...b,
      strikeRate: b.balls > 0 ? Number(((b.runs / b.balls) * 100).toFixed(2)) : 0,
    }));

  const bowlingStats = Array.from(bowlers.values()).map((bw) => ({
    ...bw,
    overs: formatOvers(bw.legalBalls),
    economy: bw.legalBalls > 0 ? Number((bw.runs / (bw.legalBalls / 6)).toFixed(2)) : 0,
  }));

  const overs = formatOvers(legalBalls);
  const runRate = legalBalls > 0 ? Number((totalRuns / (legalBalls / 6)).toFixed(2)) : 0;

  let requiredRunRate = null;
  if (target !== null && target > 0) {
    const runsRemaining = Math.max(0, target - totalRuns);
    const ballsRemaining = Math.max(0, maxOvers * 6 - legalBalls);
    if (runsRemaining === 0) {
      requiredRunRate = 0;
    } else if (ballsRemaining > 0) {
      requiredRunRate = Number((runsRemaining / (ballsRemaining / 6)).toFixed(2));
    }
  }

  const allOut = wickets >= maxWickets;
  const oversCompleted = legalBalls >= maxOvers * 6;
  const targetChased = target !== null && target > 0 && totalRuns >= target;
  const isComplete = allOut || oversCompleted || targetChased;

  return {
    status: isComplete ? INNINGS_STATUS.COMPLETED : INNINGS_STATUS.IN_PROGRESS,
    completionReason: targetChased
      ? 'target_chased'
      : allOut
        ? 'all_out'
        : oversCompleted
          ? 'overs_completed'
          : null,
    totalRuns,
    wickets,
    legalBalls,
    overs,
    runRate,
    requiredRunRate,
    extras,
    battingStats,
    bowlingStats,
    fallOfWickets,
    partnerships,
    recentBalls,
    strikerId: isComplete ? null : currentStrikerId,
    nonStrikerId: isComplete ? null : currentNonStrikerId,
    currentBowlerId: isComplete ? null : currentBowlerId,
    previousBowlerId,
    awaitingNewBatter: isComplete ? false : awaitingNewBatter,
    overJustCompleted: isComplete ? false : overJustCompleted,
    lastSequence: activeDeliveries.length
      ? activeDeliveries[activeDeliveries.length - 1].sequence
      : 0,
  };
}
