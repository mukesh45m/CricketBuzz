import mongoose from 'mongoose';

const commentarySchema = new mongoose.Schema(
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
    deliveryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Delivery',
      default: null,
      index: true,
    },
    sequence: {
      type: Number,
      default: null,
    },
    overLabel: {
      type: String,
      default: '',
    },
    type: {
      type: String,
      enum: ['ball', 'boundary', 'wicket', 'extra', 'milestone', 'manual', 'over_end', 'innings_end'],
      default: 'ball',
    },
    badgeLabel: {
      type: String,
      default: '',
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    isUndone: {
      type: Boolean,
      default: false,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

commentarySchema.index({ matchId: 1, isUndone: 1, createdAt: -1 });
commentarySchema.index({ inningsId: 1, isUndone: 1, createdAt: -1 });

export const Commentary =
  mongoose.models.Commentary || mongoose.model('Commentary', commentarySchema);
