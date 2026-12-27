import mongoose from 'mongoose';

const teamPlayerSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: true,
      index: true,
    },
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player',
      required: true,
      index: true,
    },
    jerseyNumber: {
      type: Number,
      min: 0,
      max: 999,
      default: null,
    },
    isCaptain: {
      type: Boolean,
      default: false,
    },
    isWicketkeeper: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

teamPlayerSchema.index({ teamId: 1, playerId: 1 }, { unique: true });
teamPlayerSchema.index({ teamId: 1, isActive: 1 });

export const TeamPlayer =
  mongoose.models.TeamPlayer || mongoose.model('TeamPlayer', teamPlayerSchema);
