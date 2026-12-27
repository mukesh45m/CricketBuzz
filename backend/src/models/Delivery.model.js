import mongoose from 'mongoose';

const wicketSubSchema = new mongoose.Schema(
  {
    isWicket: { type: Boolean, default: false },
    dismissalType: {
      type: String,
      enum: [
        'bowled',
        'caught',
        'lbw',
        'run_out',
        'stumped',
        'hit_wicket',
        'retired_out',
        'obstructing_field',
        'hit_twice',
        'timed_out',
        null,
      ],
      default: null,
    },
    dismissedPlayerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    fielderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    crossedOnDismissal: { type: Boolean, default: false },
  },
  { _id: false }
);

const deliverySchema = new mongoose.Schema(
  {
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      required: true,
      index: true,
    },
    inningsId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Innings',
      required: true,
      index: true,
    },
    sequence: {
      type: Number,
      required: true,
      min: 1,
    },
    overNumber: {
      type: Number,
      required: true,
      min: 0,
    },
    ballInOver: {
      type: Number,
      required: true,
      min: 0,
      max: 6,
    },
    overLabel: {
      type: String,
      required: true,
    },
    isLegal: {
      type: Boolean,
      required: true,
    },
    strikerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player',
      required: true,
    },
    nonStrikerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player',
      required: true,
    },
    bowlerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player',
      required: true,
    },
    runsOffBat: {
      type: Number,
      default: 0,
      min: 0,
      max: 6,
    },
    extraType: {
      type: String,
      enum: ['none', 'wide', 'no_ball', 'bye', 'leg_bye', 'penalty'],
      default: 'none',
    },
    extraRuns: {
      type: Number,
      default: 0,
      min: 0,
      max: 20,
    },
    penaltyRuns: {
      type: Number,
      default: 0,
      min: 0,
      max: 20,
    },
    totalRuns: {
      type: Number,
      required: true,
      min: 0,
    },
    wicket: {
      type: wicketSubSchema,
      default: () => ({ isWicket: false }),
    },
    badgeLabel: {
      type: String,
      required: true,
    },
    isUndone: {
      type: Boolean,
      default: false,
      index: true,
    },
    undoneAt: { type: Date, default: null },
    undoneBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

deliverySchema.index({ inningsId: 1, sequence: 1 }, { unique: true });
deliverySchema.index({ inningsId: 1, isUndone: 1, sequence: 1 });
deliverySchema.index({ matchId: 1, createdAt: -1 });

export const Delivery = mongoose.models.Delivery || mongoose.model('Delivery', deliverySchema);
