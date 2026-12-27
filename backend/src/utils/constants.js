export const ROLES = Object.freeze({
  VIEWER: 'viewer',
  CONDUCTOR: 'conductor',
  SUPER_ADMIN: 'super_admin',
});

export const APPROVAL_STATUS = Object.freeze({
  APPROVED: 'approved',
  PENDING: 'pending',
  REJECTED: 'rejected',
  SUSPENDED: 'suspended',
});

export const NOTIFICATION_TYPES = Object.freeze({
  ACCOUNT_APPROVED: 'account_approved',
  ACCOUNT_REJECTED: 'account_rejected',
  ACCOUNT_SUSPENDED: 'account_suspended',
  ACCOUNT_REACTIVATED: 'account_reactivated',
  MATCH_UPDATE: 'match_update',
  SYSTEM: 'system',
});

export const PLAYER_ROLES = Object.freeze({
  BATSMAN: 'Batsman',
  BOWLER: 'Bowler',
  ALL_ROUNDER: 'All-rounder',
  WICKETKEEPER: 'Wicketkeeper',
});

export const MATCH_FORMATS = Object.freeze({
  T10: 'T10',
  T20: 'T20',
  ODI: 'ODI',
  TEST: 'Test',
  CUSTOM: 'Custom',
});

export const MATCH_STATUS = Object.freeze({
  UPCOMING: 'upcoming',
  TOSS_DONE: 'toss_done',
  LIVE: 'live',
  PAUSED: 'paused',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
});

export const INNINGS_STATUS = Object.freeze({
  NOT_STARTED: 'not_started',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
});

export const FORMAT_DEFAULT_OVERS = Object.freeze({
  T10: 10,
  T20: 20,
  ODI: 50,
  Test: 90,
});
