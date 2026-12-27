import mongoose from 'mongoose';
import { PLAYER_ROLES } from '../utils/constants.js';

const playerSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Player name is required'],
      trim: true,
      minlength: [2, 'Player name must be at least 2 characters'],
      maxlength: [80, 'Player name cannot exceed 80 characters'],
    },
    role: {
      type: String,
      enum: Object.values(PLAYER_ROLES),
      required: [true, 'Player role is required'],
      index: true,
    },
    battingStyle: {
      type: String,
      trim: true,
      maxlength: 60,
      default: 'Right-hand bat',
    },
    bowlingStyle: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    nationality: {
      type: String,
      trim: true,
      maxlength: 60,
      default: '',
    },
    jerseyNumber: {
      type: Number,
      min: 0,
      max: 999,
      default: null,
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    avatarUrl: {
      type: String,
      trim: true,
      default: '',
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

playerSchema.index({ ownerId: 1, name: 1 });
playerSchema.index({ name: 'text' });

export const Player = mongoose.models.Player || mongoose.model('Player', playerSchema);
