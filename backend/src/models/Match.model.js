import mongoose from 'mongoose';
import { MATCH_FORMATS, MATCH_STATUS } from '../utils/constants.js';

const matchSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    seriesName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'Independent Fixture',
      index: true,
    },
    teamAId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: true,
      index: true,
    },
    teamBId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: true,
      index: true,
    },
    playingXI: {
      teamA: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Player' }],
      teamB: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Player' }],
    },
    format: {
      type: String,
      enum: Object.values(MATCH_FORMATS),
      required: true,
      index: true,
    },
    oversPerInnings: {
      type: Number,
      required: true,
      min: 1,
      max: 150,
    },
    matchDate: {
      type: Date,
      required: true,
      index: true,
    },
    venue: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    toss: {
      winnerTeamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
      decision: { type: String, enum: ['bat', 'bowl', null], default: null },
      conductedAt: { type: Date, default: null },
    },
    status: {
      type: String,
      enum: Object.values(MATCH_STATUS),
      default: MATCH_STATUS.UPCOMING,
      index: true,
    },
    currentInningsNumber: {
      type: Number,
      default: 0,
      min: 0,
      max: 4,
    },
    target: {
      type: Number,
      default: null,
    },
    result: {
      winnerTeamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
      resultType: {
        type: String,
        enum: ['win_runs', 'win_wickets', 'tie', 'draw', 'no_result', 'cancelled', null],
        default: null,
      },
      summary: { type: String, trim: true, default: '' },
      completedAt: { type: Date, default: null },
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    pausedReason: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

matchSchema.index({ status: 1, matchDate: -1 });
matchSchema.index({ status: 1, format: 1, matchDate: -1 });
matchSchema.index({ status: 1, isFeatured: -1, updatedAt: -1 });
matchSchema.index({ ownerId: 1, status: 1, matchDate: -1 });
matchSchema.index({ title: 'text', venue: 'text', seriesName: 'text' });

export const Match = mongoose.models.Match || mongoose.model('Match', matchSchema);
