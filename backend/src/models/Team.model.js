import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Team name is required'],
      trim: true,
      minlength: [2, 'Team name must be at least 2 characters'],
      maxlength: [80, 'Team name cannot exceed 80 characters'],
    },
    shortName: {
      type: String,
      required: [true, 'Short name is required'],
      trim: true,
      uppercase: true,
      minlength: [2, 'Short name must be at least 2 characters'],
      maxlength: [6, 'Short name cannot exceed 6 characters'],
    },
    logoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    city: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    homeVenue: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    accentColor: {
      type: String,
      trim: true,
      default: '#00E676',
    },
    isPopular: {
      type: Boolean,
      default: false,
      index: true,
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

teamSchema.index({ ownerId: 1, name: 1 }, { unique: true });
teamSchema.index({ name: 'text', shortName: 'text', city: 'text' });
teamSchema.index({ isActive: 1, isPopular: -1, createdAt: -1 });

export const Team = mongoose.models.Team || mongoose.model('Team', teamSchema);
