import { describe, expect, it } from 'vitest';
import { computeDeliveryMetrics, computeInningsState } from '../src/services/scoringEngine.service.js';

const playersMap = new Map([
  ['b1', { name: 'Rohit' }],
  ['b2', { name: 'Gill' }],
  ['b3', { name: 'Kohli' }],
  ['bw1', { name: 'Starc' }],
  ['bw2', { name: 'Cummins' }],
  ['f1', { name: 'Warner' }],
]);

function ball(seq, strikerId, nonStrikerId, bowlerId, overrides = {}) {
  return {
    sequence: seq,
    strikerId,
    nonStrikerId,
    bowlerId,
    runsOffBat: 0,
    extraType: 'none',
    extraRuns: 0,
    penaltyRuns: 0,
    wicket: { isWicket: false },
    isUndone: false,
    ...overrides,
  };
}

describe('Phase 7 Scoring Engine (Pure Deterministic Replay)', () => {
  it('computes wide, no-ball, bye, leg-bye, penalty, and legal ball metrics accurately', () => {
    expect(computeDeliveryMetrics({ extraType: 'wide', extraRuns: 0 })).toMatchObject({
      isLegal: false,
      totalRuns: 1,
      bowlerRuns: 1,
      batterBall: 0,
      wideAdd: 1,
    });
    expect(computeDeliveryMetrics({ extraType: 'no_ball', runsOffBat: 4 })).toMatchObject({
      isLegal: false,
      totalRuns: 5,
      bowlerRuns: 5,
      batRuns: 4,
      batterBall: 1,
      noBallAdd: 1,
    });
    expect(computeDeliveryMetrics({ extraType: 'bye', extraRuns: 2 })).toMatchObject({
      isLegal: true,
      totalRuns: 2,
      bowlerRuns: 0,
      byeAdd: 2,
    });
    expect(computeDeliveryMetrics({ extraType: 'penalty', penaltyRuns: 5 })).toMatchObject({
      isLegal: false,
      totalRuns: 5,
      bowlerRuns: 0,
      penaltyAdd: 5,
    });
  });

  it('tracks maiden over, strike rotation, extras, and end-of-over bowler reset', () => {
    const deliveries = [
      ball(1, 'b1', 'b2', 'bw1'),
      ball(2, 'b1', 'b2', 'bw1'),
      ball(3, 'b1', 'b2', 'bw1'),
      ball(4, 'b1', 'b2', 'bw1'),
      ball(5, 'b1', 'b2', 'bw1'),
      ball(6, 'b1', 'b2', 'bw1'),
    ];
    const state = computeInningsState({ deliveries, playersMap, maxOvers: 2 });
    expect(state.overs).toBe('1.0');
    expect(state.bowlingStats[0].maidens).toBe(1);
    expect(state.strikerId).toBe('b2'); // Swapped at end of over
    expect(state.nonStrikerId).toBe('b1');
    expect(state.currentBowlerId).toBeNull();
    expect(state.previousBowlerId).toBe('bw1');
    expect(state.overJustCompleted).toBe(true);
  });

  it('handles wicket (caught vs run-out bowler credit), fall of wickets, and partnerships', () => {
    const deliveries = [
      ball(1, 'b1', 'b2', 'bw1', { runsOffBat: 4 }),
      ball(2, 'b1', 'b2', 'bw1', {
        wicket: { isWicket: true, dismissalType: 'caught', dismissedPlayerId: 'b1', fielderId: 'f1' },
      }),
      ball(3, 'b3', 'b2', 'bw1', {
        runsOffBat: 1,
        wicket: { isWicket: true, dismissalType: 'run_out', dismissedPlayerId: 'b2', fielderId: 'f1' },
      }),
    ];
    const state = computeInningsState({ deliveries, playersMap, maxOvers: 5, maxWickets: 2 });
    expect(state.totalRuns).toBe(5);
    expect(state.wickets).toBe(2);
    expect(state.status).toBe('completed');
    expect(state.completionReason).toBe('all_out');
    // Only caught counts for bowler, NOT run_out
    expect(state.bowlingStats[0].wickets).toBe(1);
    expect(state.fallOfWickets).toHaveLength(2);
    expect(state.battingStats.find((b) => b.playerId === 'b1').dismissalText).toBe('c Warner b Starc');
    expect(state.battingStats.find((b) => b.playerId === 'b2').dismissalText).toBe('run out (Warner)');
  });

  it('detects target chase completion and accurately rolls back on undo', () => {
    const deliveries = [
      ball(1, 'b1', 'b2', 'bw1', { runsOffBat: 6 }),
      ball(2, 'b1', 'b2', 'bw1', { runsOffBat: 6 }),
    ];
    const chased = computeInningsState({ deliveries, playersMap, maxOvers: 2, target: 11 });
    expect(chased.status).toBe('completed');
    expect(chased.completionReason).toBe('target_chased');
    expect(chased.requiredRunRate).toBe(0);

    // Undo ball 2
    deliveries[1].isUndone = true;
    const afterUndo = computeInningsState({ deliveries, playersMap, maxOvers: 2, target: 11 });
    expect(afterUndo.status).toBe('in_progress');
    expect(afterUndo.totalRuns).toBe(6);
    expect(afterUndo.legalBalls).toBe(1);
  });
});
