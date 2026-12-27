import mongoose from 'mongoose';
import { User } from '../models/User.model.js';
import { Team } from '../models/Team.model.js';
import { Match } from '../models/Match.model.js';
import { Notification } from '../models/Notification.model.js';
import { recordAuditLog } from '../services/audit.service.js';
import { ApiError } from '../utils/ApiError.js';
import {
  ROLES,
  APPROVAL_STATUS,
  MATCH_STATUS,
  NOTIFICATION_TYPES,
} from '../utils/constants.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/apiResponse.js';

export const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    totalConductors,
    pendingApprovals,
    totalTeams,
    totalMatches,
    liveMatches,
  ] = await Promise.all([
    // Platform users: Super Admin account excluded.
    User.countDocuments({
      role: { $ne: ROLES.SUPER_ADMIN },
    }),

    // All conductor accounts, regardless of approval status.
    User.countDocuments({
      role: ROLES.CONDUCTOR,
    }),

    User.countDocuments({
      role: ROLES.CONDUCTOR,
      approvalStatus: APPROVAL_STATUS.PENDING,
    }),

    // Only active teams.
    Team.countDocuments({
      isActive: true,
    }),

    Match.countDocuments(),

    // Live includes paused matches.
    Match.countDocuments({
      status: {
        $in: [MATCH_STATUS.LIVE, MATCH_STATUS.PAUSED],
      },
    }),
  ]);

  return sendResponse(res, {
    message: 'Admin dashboard statistics fetched successfully.',
    data: {
      totalUsers,
      totalConductors,
      pendingApprovals,
      totalTeams,
      totalMatches,
      liveMatches,
    },
  });
});

function serializeConductor(user) {
  return {
    ...user.toPublicJSON(),
    reviewedBy: user.reviewedBy ? String(user.reviewedBy) : null,
    reviewedAt: user.reviewedAt || null,
  };
}

export const listPendingConductors = asyncHandler(async (req, res) => {
  const { page, limit } = req.validatedQuery;
  const skip = (page - 1) * limit;

  const [conductors, total] = await Promise.all([
    User.find({
      role: ROLES.CONDUCTOR,
      approvalStatus: APPROVAL_STATUS.PENDING,
    })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments({
      role: ROLES.CONDUCTOR,
      approvalStatus: APPROVAL_STATUS.PENDING,
    }),
  ]);

  sendResponse(res, {
    message: 'Pending conductor applications retrieved.',
    data: conductors.map((user) => ({
      id: String(user._id),
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      organization: user.organization || '',
      bio: user.bio || '',
      approvalStatus: user.approvalStatus,
      createdAt: user.createdAt,
    })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const getConductorDetails = asyncHandler(async (req, res) => {
  const conductor = await User.findOne({
    _id: req.params.id,
    role: ROLES.CONDUCTOR,
  });

  if (!conductor) {
    throw new ApiError(404, 'Conductor account not found.', 'NOT_FOUND');
  }

  sendResponse(res, {
    message: 'Conductor profile retrieved.',
    data: serializeConductor(conductor),
  });
});

async function reviewPendingConductor({ req, res, approvalStatus, reason = '' }) {
  const session = await mongoose.startSession();
  let conductor;

  try {
    await session.withTransaction(async () => {
      conductor = await User.findOneAndUpdate(
        {
          _id: req.params.id,
          role: ROLES.CONDUCTOR,
          approvalStatus: APPROVAL_STATUS.PENDING,
        },
        {
          $set: {
            approvalStatus,
            approvalNote: reason,
            reviewedBy: req.user._id,
            reviewedAt: new Date(),
          },
        },
        { new: true, runValidators: true, session }
      );

      if (!conductor) {
        const existing = await User.findById(req.params.id).session(session);
        if (!existing || existing.role !== ROLES.CONDUCTOR) {
          throw new ApiError(404, 'Conductor account not found.', 'NOT_FOUND');
        }
        throw new ApiError(
          409,
          'This conductor application has already been reviewed.',
          'CONDUCTOR_ALREADY_REVIEWED'
        );
      }

      const approved = approvalStatus === APPROVAL_STATUS.APPROVED;
      await Notification.create(
        [
          {
            recipientId: conductor._id,
            type: approved
              ? NOTIFICATION_TYPES.ACCOUNT_APPROVED
              : NOTIFICATION_TYPES.ACCOUNT_REJECTED,
            title: approved ? 'Conductor account approved' : 'Conductor application rejected',
            message: approved
              ? 'Your conductor account has been approved. You can now create teams and manage matches.'
              : `Your conductor application was rejected. Reason: ${reason}`,
            metadata: {
              reviewedBy: req.user._id,
              approvalStatus,
            },
          },
        ],
        { session }
      );
    });
  } finally {
    await session.endSession();
  }

  await recordAuditLog({
    req,
    action:
      approvalStatus === APPROVAL_STATUS.APPROVED
        ? 'admin.conductor_approved'
        : 'admin.conductor_rejected',
    resourceType: 'User',
    resourceId: conductor._id,
    summary:
      approvalStatus === APPROVAL_STATUS.APPROVED
        ? `Approved conductor ${conductor.email}`
        : `Rejected conductor ${conductor.email}`,
    metadata: {
      approvalStatus,
      ...(reason ? { reason } : {}),
    },
  });

  sendResponse(res, {
    message:
      approvalStatus === APPROVAL_STATUS.APPROVED
        ? 'Conductor application approved successfully.'
        : 'Conductor application rejected successfully.',
    data: serializeConductor(conductor),
  });
}

export const approveConductor = asyncHandler(async (req, res) => {
  await reviewPendingConductor({
    req,
    res,
    approvalStatus: APPROVAL_STATUS.APPROVED,
  });
});

export const rejectConductor = asyncHandler(async (req, res) => {
  await reviewPendingConductor({
    req,
    res,
    approvalStatus: APPROVAL_STATUS.REJECTED,
    reason: req.body.reason,
  });
});

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const listAdminUsers = asyncHandler(async (req, res) => {
  const { page, limit, search, role, status } = req.validatedQuery;
  const skip = (page - 1) * limit;

  const filter = {
    role: { $in: [ROLES.VIEWER, ROLES.CONDUCTOR] },
  };

  if (role) {
    filter.role = role;
  }

  if (status === 'active') {
    filter.isActive = true;
  } else if (status === 'blocked') {
    filter.isActive = false;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { name: regex },
      { email: regex },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('-password -tokenVersion')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  return sendResponse(res, {
    message: 'Platform users retrieved successfully.',
    data: users.map((user) => ({
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
      approvalStatus: user.approvalStatus,
      isActive: user.isActive,
      phone: user.phone || '',
      organization: user.organization || '',
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt || null,
    })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const getAdminUserDetails = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    _id: req.params.id,
    role: { $in: [ROLES.VIEWER, ROLES.CONDUCTOR] },
  });

  if (!user) {
    throw new ApiError(404, 'User account not found.', 'NOT_FOUND');
  }

  return sendResponse(res, {
    message: 'User details retrieved successfully.',
    data: user.toPublicJSON(),
  });
});

export const updateAdminUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;

  const user = await User.findOneAndUpdate(
    {
      _id: req.params.id,
      role: { $in: [ROLES.VIEWER, ROLES.CONDUCTOR] },
      isActive: { $ne: isActive },
    },
    {
      $set: { isActive },
      $inc: { tokenVersion: 1 },
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!user) {
    const existing = await User.findOne({
      _id: req.params.id,
      role: { $in: [ROLES.VIEWER, ROLES.CONDUCTOR] },
    });

    if (!existing) {
      throw new ApiError(404, 'User account not found.', 'NOT_FOUND');
    }

    return sendResponse(res, {
      message: `User is already ${isActive ? 'active' : 'blocked'}.`,
      data: existing.toPublicJSON(),
    });
  }

  await recordAuditLog({
    req,
    action: isActive ? 'admin.user_unblocked' : 'admin.user_blocked',
    resourceType: 'User',
    resourceId: user._id,
    summary: `${isActive ? 'Unblocked' : 'Blocked'} user ${user.email}`,
    metadata: { isActive },
  });

  return sendResponse(res, {
    message: `User ${isActive ? 'unblocked' : 'blocked'} successfully.`,
    data: user.toPublicJSON(),
  });
});
