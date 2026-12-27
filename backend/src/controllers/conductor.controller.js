import mongoose from 'mongoose';
import { Match } from '../models/Match.model.js';
import { Team } from '../models/Team.model.js';
import { Notification } from '../models/Notification.model.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/apiResponse.js';
import { MATCH_STATUS } from '../utils/constants.js';

export const getConductorOverview = asyncHandler(async (req, res) => {
  const ownerId = req.user._id;

  const [
    totalTeams,
    totalMatches,
    liveMatches,
    upcomingMatches,
    completedMatches,
    recentMatchDocs,
    recentNotifications,
    unreadNotifications,
  ] = await Promise.all([
    Team.countDocuments({ ownerId, isActive: true }),
    Match.countDocuments({ ownerId }),
    Match.countDocuments({
      ownerId,
      status: { $in: [MATCH_STATUS.LIVE, MATCH_STATUS.PAUSED] },
    }),
    Match.countDocuments({
      ownerId,
      status: { $in: [MATCH_STATUS.UPCOMING, MATCH_STATUS.TOSS_DONE] },
    }),
    Match.countDocuments({ ownerId, status: MATCH_STATUS.COMPLETED }),
    Match.find({ ownerId })
      .populate([
        { path: 'teamAId', select: 'name shortName logoUrl accentColor' },
        { path: 'teamBId', select: 'name shortName logoUrl accentColor' },
      ])
      .sort({ updatedAt: -1 })
      .limit(6)
      .lean(),
    Notification.find({ recipientId: ownerId }).sort({ createdAt: -1 }).limit(6).lean(),
    Notification.countDocuments({ recipientId: ownerId, read: false }),
  ]);

  const recentMatches = recentMatchDocs.map((m) => ({
    id: String(m._id),
    title:
      m.title || `${m.teamAId?.shortName || 'TBA'} vs ${m.teamBId?.shortName || 'TBA'}`,
    seriesName: m.seriesName,
    format: m.format,
    status: m.status,
    matchDate: m.matchDate,
    venue: m.venue,
    teamA: m.teamAId
      ? {
          id: String(m.teamAId._id),
          name: m.teamAId.name,
          shortName: m.teamAId.shortName,
          logoUrl: m.teamAId.logoUrl || '',
          accentColor: m.teamAId.accentColor || '#00E676',
        }
      : null,
    teamB: m.teamBId
      ? {
          id: String(m.teamBId._id),
          name: m.teamBId.name,
          shortName: m.teamBId.shortName,
          logoUrl: m.teamBId.logoUrl || '',
          accentColor: m.teamBId.accentColor || '#00E676',
        }
      : null,
  }));

  sendResponse(res, {
    message: 'Conductor overview retrieved.',
    data: {
      account: {
        role: req.user.role,
        approvalStatus: req.user.approvalStatus,
        approvalNote: req.user.approvalNote || '',
        reviewedAt: req.user.reviewedAt || null,
        isActive: req.user.isActive,
      },
      stats: {
        totalTeams,
        totalMatches,
        liveMatches,
        upcomingMatches,
        completedMatches,
      },
      recentMatches,
      recentNotifications: recentNotifications.map((n) => ({
        id: String(n._id),
        type: n.type,
        title: n.title,
        message: n.message,
        read: n.read,
        createdAt: n.createdAt,
      })),
      unreadNotifications,
    },
  });
});

export const listNotifications = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
  const skip = (page - 1) * limit;

  const [docs, total, unreadCount] = await Promise.all([
    Notification.find({ recipientId: req.user._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments({ recipientId: req.user._id }),
    Notification.countDocuments({ recipientId: req.user._id, read: false }),
  ]);

  sendResponse(res, {
    message: 'Notifications retrieved.',
    data: docs.map((n) => ({
      id: String(n._id),
      type: n.type,
      title: n.title,
      message: n.message,
      read: n.read,
      createdAt: n.createdAt,
    })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      unreadCount,
    },
  });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid notification ID.', 'INVALID_ID');
  }

  const notification = await Notification.findOneAndUpdate(
    { _id: id, recipientId: req.user._id },
    { $set: { read: true } },
    { new: true }
  ).lean();

  if (!notification) {
    throw new ApiError(404, 'Notification not found.', 'NOT_FOUND');
  }

  sendResponse(res, {
    message: 'Notification marked as read.',
    data: { id: String(notification._id), read: true },
  });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { recipientId: req.user._id, read: false },
    { $set: { read: true } }
  );

  sendResponse(res, {
    message: 'All notifications marked as read.',
    data: { updatedCount: result.modifiedCount || 0 },
  });
});
