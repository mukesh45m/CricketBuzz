import { AuditLog } from '../models/AuditLog.model.js';
import { logger } from '../config/logger.js';

const REDACTED_KEYS = new Set(['password', 'currentPassword', 'newPassword', 'token', 'secret']);

function sanitizeMetadata(input) {
  if (!input || typeof input !== 'object') return {};
  const output = {};
  for (const [key, value] of Object.entries(input)) {
    if (REDACTED_KEYS.has(key)) {
      output[key] = '[REDACTED]';
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      output[key] = sanitizeMetadata(value);
    } else {
      output[key] = value;
    }
  }
  return output;
}

export async function recordAuditLog({
  req = null,
  actor = null,
  action,
  resourceType,
  resourceId = null,
  summary,
  metadata = {},
}) {
  try {
    const resolvedActor = actor || req?.user || null;
    await AuditLog.create({
      actorId: resolvedActor?._id || resolvedActor?.id || null,
      actorRole: resolvedActor?.role || 'anonymous',
      action,
      resourceType,
      resourceId,
      summary,
      metadata: sanitizeMetadata(metadata),
      ip: req?.ip || req?.socket?.remoteAddress || '',
      userAgent: typeof req?.headers?.['user-agent'] === 'string'
        ? req.headers['user-agent'].slice(0, 240)
        : '',
    });
  } catch (err) {
    logger.error({ err: err.message, action, resourceType }, 'Failed to write audit log');
  }
}
