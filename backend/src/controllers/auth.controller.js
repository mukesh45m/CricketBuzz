import { User } from '../models/User.model.js';
import { Notification } from '../models/Notification.model.js';
import { recordAuditLog } from '../services/audit.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/apiResponse.js';
import { APPROVAL_STATUS, NOTIFICATION_TYPES, ROLES } from '../utils/constants.js';
import { clearAuthCookie, setAuthCookie, signAccessToken } from '../utils/jwt.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone, organization } = req.body;

  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.', 'EMAIL_IN_USE');
  }

  const approvalStatus =
    role === ROLES.CONDUCTOR ? APPROVAL_STATUS.PENDING : APPROVAL_STATUS.APPROVED;

  const user = await User.create({
    name,
    email,
    password,
    role,
    approvalStatus,
    phone,
    organization,
    lastLoginAt: new Date(),
  });

  await Notification.create({
    recipientId: user._id,
    type: NOTIFICATION_TYPES.SYSTEM,
    title:
      role === ROLES.CONDUCTOR
        ? 'Conductor application received'
        : 'Welcome to CricketBuzz',
    message:
      role === ROLES.CONDUCTOR
        ? 'Your conductor account is pending Super Admin approval. You will be notified once reviewed.'
        : 'Your viewer account is active. Enjoy live cricket scores and real-time commentary.',
  });

  await recordAuditLog({
    req,
    actor: user,
    action: 'auth.register',
    resourceType: 'User',
    resourceId: user._id,
    summary: `Registered ${role} account (${email})`,
    metadata: { role, approvalStatus },
  });

  const token = signAccessToken(user);
  setAuthCookie(res, token);

  sendResponse(res, {
    statusCode: 201,
    message:
      role === ROLES.CONDUCTOR
        ? 'Registration successful. Your conductor account is awaiting Super Admin approval.'
        : 'Registration successful.',
    data: {
      user: user.toPublicJSON(),
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password +tokenVersion');
  if (!user) {
    await recordAuditLog({
      req,
      action: 'auth.login_failed',
      resourceType: 'User',
      summary: `Failed login attempt for unknown email (${email})`,
    });
    throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const passwordValid = await user.comparePassword(password);
  if (!passwordValid) {
    await recordAuditLog({
      req,
      actor: user,
      action: 'auth.login_failed',
      resourceType: 'User',
      resourceId: user._id,
      summary: `Failed login attempt for ${email}`,
    });
    throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'This account has been deactivated.', 'ACCOUNT_DEACTIVATED');
  }

  if (user.approvalStatus === APPROVAL_STATUS.SUSPENDED) {
    throw new ApiError(
      403,
      'Your account has been suspended. Please contact an administrator.',
      'ACCOUNT_SUSPENDED'
    );
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signAccessToken(user);
  setAuthCookie(res, token);

  await recordAuditLog({
    req,
    actor: user,
    action: 'auth.login',
    resourceType: 'User',
    resourceId: user._id,
    summary: `User signed in (${email})`,
  });

  sendResponse(res, {
    message: 'Login successful.',
    data: {
      user: user.toPublicJSON(),
    },
  });
});

export const logout = asyncHandler(async (req, res) => {
  if (req.user) {
    await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
    await recordAuditLog({
      req,
      actor: req.user,
      action: 'auth.logout',
      resourceType: 'User',
      resourceId: req.user._id,
      summary: `User signed out (${req.user.email})`,
    });
  }

  clearAuthCookie(res);

  sendResponse(res, {
    message: 'Logged out successfully.',
    data: null,
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const unreadNotifications = await Notification.countDocuments({
    recipientId: req.user._id,
    read: false,
  });

  sendResponse(res, {
    message: 'Authenticated user retrieved.',
    data: {
      user: req.user.toPublicJSON(),
      unreadNotifications,
    },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'phone', 'organization', 'bio'];
  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true, runValidators: true }
  );

  await recordAuditLog({
    req,
    actor: user,
    action: 'auth.profile_update',
    resourceType: 'User',
    resourceId: user._id,
    summary: `Updated profile fields: ${Object.keys(updates).join(', ')}`,
    metadata: { fields: Object.keys(updates) },
  });

  sendResponse(res, {
    message: 'Profile updated successfully.',
    data: {
      user: user.toPublicJSON(),
    },
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password +tokenVersion');
  if (!user) {
    throw new ApiError(404, 'User not found.', 'NOT_FOUND');
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.', 'INVALID_CURRENT_PASSWORD');
  }

  user.password = newPassword;
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();

  // Issue a fresh cookie so the current session remains signed in while older sessions are revoked
  const token = signAccessToken(user);
  setAuthCookie(res, token);

  await recordAuditLog({
    req,
    actor: user,
    action: 'auth.password_change',
    resourceType: 'User',
    resourceId: user._id,
    summary: `Changed password for ${user.email}`,
  });

  sendResponse(res, {
    message: 'Password changed successfully. Other active sessions were signed out.',
    data: {
      user: user.toPublicJSON(),
    },
  });
});
