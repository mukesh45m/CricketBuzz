import mongoose from 'mongoose';
import { INNINGS_STATUS } from '../utils/constants.js';

const battingStatSchema = new mongoose.Schema(
  {
    playerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true },
    name: { type: String, required: true },
    battingOrder: { type: Number, default: 0 },
    runs: { type: Number, default: 0 },
    balls: { type: Number, default: 0 },
    fours: { type: Number, default: 0 },
    sixes: { type: Number, default: 0 },
    strikeRate: { type: Number, default: 0 },
    isOut: { type: Boolean, default: false },
    dismissalText: { type: String, default: 'not out' },
    dismissalType: { type: String, default: null },
    bowlerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    fielderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
  },
  { _id: false }
);

const bowlingStatSchema = new mongoose.Schema(
  {
    playerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true },
    name: { type: String, required: true },
    legalBalls: { type: Number, default: 0 },
    overs: { type: String, default: '0.0' },
    maidens: { type: Number, default: 0 },
    runs: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    economy: { type: Number, default: 0 },
    wides: { type: Number, default: 0 },
    noBalls: { type: Number, default: 0 },
  },
  { _id: false }
);

const fallOfWicketSchema = new mongoose.Schema(
  {
    wicketNumber: { type: Number, required: true },
    score: { type: Number, required: true },
    overLabel: { type: String, required: true },
    playerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true },
    playerName: { type: String, required: true },
  },
  { _id: false }
);

const partnershipSchema = new mongoose.Schema(
  {
    wicketNumber: { type: Number, required: true },
    batterOneId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true },
    batterOneName: { type: String, required: true },
    batterTwoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true },
    batterTwoName: { type: String, required: true },
    runs: { type: Number, default: 0 },
    balls: { type: Number, default: 0 },
    batterOneRuns: { type: Number, default: 0 },
    batterTwoRuns: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { _id: false }
);

const inningsSchema = new mongoose.Schema(
  {
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      required: true,
      index: true,
    },
    inningsNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 4,
    },
    battingTeamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: true,
    },
    bowlingTeamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(INNINGS_STATUS),
      default: INNINGS_STATUS.NOT_STARTED,
    },
    strikerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    nonStrikerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    currentBowlerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    previousBowlerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    totalRuns: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    legalBalls: { type: Number, default: 0 },
    overs: { type: String, default: '0.0' },
    maxOvers: { type: Number, required: true },
    target: { type: Number, default: null },
    runRate: { type: Number, default: 0 },
    requiredRunRate: { type: Number, default: null },
    extras: {
      wides: { type: Number, default: 0 },
      noBalls: { type: Number, default: 0 },
      byes: { type: Number, default: 0 },
      legByes: { type: Number, default: 0 },
      penalties: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
    },
    battingStats: { type: [battingStatSchema], default: [] },
    bowlingStats: { type: [bowlingStatSchema], default: [] },
    fallOfWickets: { type: [fallOfWicketSchema], default: [] },
    partnerships: { type: [partnershipSchema], default: [] },
    lastSequence: { type: Number, default: 0 },
    recentBalls: { type: [String], default: [] },
    completedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

inningsSchema.index({ matchId: 1, inningsNumber: 1 }, { unique: true });

export const Innings = mongoose.models.Innings || mongoose.model('Innings', inningsSchema);
