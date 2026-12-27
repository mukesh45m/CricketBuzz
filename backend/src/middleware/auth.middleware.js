import { env } from '../config/env.js';
import { User } from '../models/User.model.js';
import { ApiError } from '../utils/ApiError.js';
import { APPROVAL_STATUS, ROLES } from '../utils/constants.js';
import { verifyAccessToken } from '../utils/jwt.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function extractToken(req) {
  const cookieToken = req.cookies?.[env.COOKIE_NAME];
  if (cookieToken && typeof cookieToken === 'string') {
    return cookieToken;
  }
  return null;
}

async function resolveUserFromRequest(req) {
  const token = extractToken(req);
  if (!token) {
    throw new ApiError(401, 'Authentication required. Please log in.', 'AUTH_REQUIRED');
  }

  const payload = verifyAccessToken(token);
  const user = await User.findById(payload.sub).select('+tokenVersion');

  if (!user || !user.isActive) {
    throw new ApiError(401, 'Account is unavailable or deactivated.', 'AUTH_INVALID');
  }

  if ((user.tokenVersion ?? 0) !== (payload.tv ?? 0)) {
    throw new ApiError(401, 'Session has been revoked. Please log in again.', 'SESSION_REVOKED');
  }

  return user;
}

export const requireAuth = asyncHandler(async (req, _res, next) => {
  req.user = await resolveUserFromRequest(req);
  next();
});

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  try {
    const token = extractToken(req);
    if (token) {
      req.user = await resolveUserFromRequest(req);
    } else {
      req.user = null;
    }
  } catch {
    req.user = null;
  }
  next();
});

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required', 'AUTH_REQUIRED'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(403, 'You do not have permission to perform this action.', 'FORBIDDEN')
      );
    }

    return next();
  };
}

export function requireApprovedConductor(req, _res, next) {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required', 'AUTH_REQUIRED'));
  }

  if (req.user.role === ROLES.SUPER_ADMIN) {
    return next();
  }

  if (req.user.role !== ROLES.CONDUCTOR) {
    return next(new ApiError(403, 'Conductor access required.', 'FORBIDDEN'));
  }

  if (req.user.approvalStatus === APPROVAL_STATUS.PENDING) {
    return next(
      new ApiError(
        403,
        'Your conductor account is pending Super Admin approval.',
        'ACCOUNT_PENDING'
      )
    );
  }

  if (req.user.approvalStatus === APPROVAL_STATUS.REJECTED) {
    return next(
      new ApiError(
        403,
        'Your conductor account application was rejected.',
        'ACCOUNT_REJECTED'
      )
    );
  }

  if (req.user.approvalStatus === APPROVAL_STATUS.SUSPENDED) {
    return next(
      new ApiError(
        403,
        'Your conductor account has been suspended by an administrator.',
        'ACCOUNT_SUSPENDED'
      )
    );
  }

  return next();
}

export function requireOwnership(Model, { param = 'id', ownerField = 'ownerId', attachAs = 'resource' } = {}) {
  return asyncHandler(async (req, _res, next) => {
    if (!req.user) {
      throw new ApiError(401, 'Authentication required', 'AUTH_REQUIRED');
    }

    const resourceId = req.params[param];
    const doc = await Model.findById(resourceId);
    if (!doc) {
      throw new ApiError(404, 'Requested resource not found.', 'NOT_FOUND');
    }

    if (req.user.role !== ROLES.SUPER_ADMIN) {
      const ownerId = doc[ownerField];
      if (!ownerId || String(ownerId) !== String(req.user._id)) {
        throw new ApiError(
          403,
          'You do not have permission to access this resource.',
          'OWNERSHIP_REQUIRED'
        );
      }
    }

    req[attachAs] = doc;
    next();
  });
}
