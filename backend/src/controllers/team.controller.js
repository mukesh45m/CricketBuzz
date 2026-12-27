import mongoose from 'mongoose';
import { Team } from '../models/Team.model.js';
import { Player } from '../models/Player.model.js';
import { TeamPlayer } from '../models/TeamPlayer.model.js';
import { recordAuditLog } from '../services/audit.service.js';
import { cacheInvalidatePrefix } from '../services/cache.service.js';
import { deleteLocalUploadIfExists, getPublicFileUrl } from '../services/storage.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/apiResponse.js';
import { ROLES } from '../utils/constants.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function serializeTeam(team, playerCount = undefined) {
  return {
    id: String(team._id),
    ownerId: String(team.ownerId),
    name: team.name,
    shortName: team.shortName,
    logoUrl: team.logoUrl || '',
    city: team.city || '',
    homeVenue: team.homeVenue || '',
    description: team.description || '',
    accentColor: team.accentColor || '#00E676',
    isPopular: Boolean(team.isPopular),
    isActive: Boolean(team.isActive),
    ...(playerCount !== undefined ? { playerCount } : {}),
    createdAt: team.createdAt,
    updatedAt: team.updatedAt,
  };
}

function serializeRosterEntry(entry) {
  const player = entry.playerId;
  return {
    id: String(player._id),
    rosterId: String(entry._id),
    name: player.name,
    role: player.role,
    battingStyle: player.battingStyle || '',
    bowlingStyle: player.bowlingStyle || '',
    nationality: player.nationality || '',
    bio: player.bio || '',
    avatarUrl: player.avatarUrl || '',
    jerseyNumber: entry.jerseyNumber ?? player.jerseyNumber ?? null,
    isCaptain: Boolean(entry.isCaptain),
    isWicketkeeper: Boolean(entry.isWicketkeeper),
  };
}

export const listOwnTeams = asyncHandler(async (req, res) => {
  const { search, page, limit } = req.validatedQuery;
  const filter = { isActive: true };

  if (req.user.role !== ROLES.SUPER_ADMIN) {
    filter.ownerId = req.user._id;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { shortName: regex }, { city: regex }];
  }

  const skip = (page - 1) * limit;
  const [docs, total] = await Promise.all([
    Team.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Team.countDocuments(filter),
  ]);

  const teamIds = docs.map((t) => t._id);
  const counts = await TeamPlayer.aggregate([
    { $match: { teamId: { $in: teamIds }, isActive: true } },
    { $group: { _id: '$teamId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  sendResponse(res, {
    message: 'Teams retrieved.',
    data: docs.map((t) => serializeTeam(t, countMap.get(String(t._id)) || 0)),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const createTeam = asyncHandler(async (req, res) => {
  const { name, shortName, city, homeVenue, description, accentColor } = req.body;

  const existing = await Team.findOne({ ownerId: req.user._id, name }).lean();
  if (existing && existing.isActive) {
    throw new ApiError(409, `You already have a team named "${name}".`, 'DUPLICATE_TEAM');
  }

  let team;
  if (existing && !existing.isActive) {
    team = await Team.findByIdAndUpdate(
      existing._id,
      { $set: { shortName, city, homeVenue, description, accentColor, isActive: true } },
      { new: true, runValidators: true }
    );
  } else {
    team = await Team.create({
      ownerId: req.user._id,
      name,
      shortName,
      city,
      homeVenue,
      description,
      accentColor,
    });
  }

  await cacheInvalidatePrefix('public:');
  await recordAuditLog({
    req,
    action: 'team.create',
    resourceType: 'Team',
    resourceId: team._id,
    summary: `Created team ${team.name} (${team.shortName})`,
  });

  sendResponse(res, {
    statusCode: 201,
    message: 'Team created successfully.',
    data: serializeTeam(team, 0),
  });
});

export const getOwnTeamDetail = asyncHandler(async (req, res) => {
  const team = req.resource;
  if (!team.isActive) {
    throw new ApiError(404, 'Team not found.', 'NOT_FOUND');
  }

  const rosterDocs = await TeamPlayer.find({ teamId: team._id, isActive: true })
    .populate('playerId')
    .sort({ isCaptain: -1, isWicketkeeper: -1, createdAt: 1 })
    .lean();

  const roster = rosterDocs
    .filter((entry) => entry.playerId && entry.playerId.isActive)
    .map(serializeRosterEntry);

  sendResponse(res, {
    message: 'Team details retrieved.',
    data: {
      ...serializeTeam(team, roster.length),
      players: roster,
    },
  });
});

export const updateTeam = asyncHandler(async (req, res) => {
  const team = req.resource;
  const allowed = ['name', 'shortName', 'city', 'homeVenue', 'description', 'accentColor'];
  for (const field of allowed) {
    if (req.body[field] !== undefined) {
      team[field] = req.body[field];
    }
  }
  await team.save();

  await cacheInvalidatePrefix('public:');
  await recordAuditLog({
    req,
    action: 'team.update',
    resourceType: 'Team',
    resourceId: team._id,
    summary: `Updated team ${team.name}`,
    metadata: { fields: Object.keys(req.body) },
  });

  sendResponse(res, {
    message: 'Team updated successfully.',
    data: serializeTeam(team),
  });
});

export const deleteTeam = asyncHandler(async (req, res) => {
  const team = req.resource;
  team.isActive = false;
  await team.save();

  await cacheInvalidatePrefix('public:');
  await recordAuditLog({
    req,
    action: 'team.delete',
    resourceType: 'Team',
    resourceId: team._id,
    summary: `Archived team ${team.name}`,
  });

  sendResponse(res, {
    message: 'Team removed successfully.',
    data: { id: String(team._id) },
  });
});

export const uploadTeamLogo = asyncHandler(async (req, res) => {
  const team = req.resource;
  if (!req.file) {
    throw new ApiError(400, 'Please attach a PNG, JPEG, or WebP logo file.', 'FILE_REQUIRED');
  }

  const previousUrl = team.logoUrl;
  team.logoUrl = getPublicFileUrl(`logos/${req.file.filename}`);
  await team.save();

  if (previousUrl && previousUrl !== team.logoUrl) {
    await deleteLocalUploadIfExists(previousUrl);
  }

  await cacheInvalidatePrefix('public:');
  await recordAuditLog({
    req,
    action: 'team.logo_upload',
    resourceType: 'Team',
    resourceId: team._id,
    summary: `Updated logo for team ${team.name}`,
  });

  sendResponse(res, {
    message: 'Team logo uploaded successfully.',
    data: serializeTeam(team),
  });
});

export const addPlayerToTeam = asyncHandler(async (req, res) => {
  const team = req.resource;
  const {
    playerId,
    name,
    role,
    battingStyle,
    bowlingStyle,
    nationality,
    jerseyNumber,
    bio,
    isCaptain,
    isWicketkeeper,
  } = req.body;

  let player;
  if (playerId) {
    if (!mongoose.isValidObjectId(playerId)) {
      throw new ApiError(400, 'Invalid player ID.', 'INVALID_ID');
    }
    player = await Player.findById(playerId);
    if (!player || !player.isActive) {
      throw new ApiError(404, 'Player not found.', 'NOT_FOUND');
    }
    if (req.user.role !== ROLES.SUPER_ADMIN && String(player.ownerId) !== String(req.user._id)) {
      throw new ApiError(403, 'You can only attach players you own.', 'OWNERSHIP_REQUIRED');
    }
  } else {
    player = await Player.create({
      ownerId: team.ownerId,
      name,
      role,
      battingStyle,
      bowlingStyle,
      nationality,
      jerseyNumber,
      bio,
    });
  }

  if (isCaptain) {
    await TeamPlayer.updateMany({ teamId: team._id, isCaptain: true }, { $set: { isCaptain: false } });
  }
  if (isWicketkeeper) {
    await TeamPlayer.updateMany(
      { teamId: team._id, isWicketkeeper: true },
      { $set: { isWicketkeeper: false } }
    );
  }

  const existingLink = await TeamPlayer.findOne({ teamId: team._id, playerId: player._id });
  let link;
  if (existingLink) {
    if (existingLink.isActive) {
      throw new ApiError(409, 'Player is already in this team squad.', 'ALREADY_IN_TEAM');
    }
    existingLink.isActive = true;
    existingLink.jerseyNumber = jerseyNumber ?? player.jerseyNumber ?? null;
    existingLink.isCaptain = Boolean(isCaptain);
    existingLink.isWicketkeeper = Boolean(isWicketkeeper);
    link = await existingLink.save();
  } else {
    link = await TeamPlayer.create({
      ownerId: team.ownerId,
      teamId: team._id,
      playerId: player._id,
      jerseyNumber: jerseyNumber ?? player.jerseyNumber ?? null,
      isCaptain: Boolean(isCaptain),
      isWicketkeeper: Boolean(isWicketkeeper),
      isActive: true,
    });
  }

  await recordAuditLog({
    req,
    action: 'team.player_add',
    resourceType: 'TeamPlayer',
    resourceId: link._id,
    summary: `Added player ${player.name} to ${team.name}`,
  });

  sendResponse(res, {
    statusCode: 201,
    message: 'Player added to squad.',
    data: serializeRosterEntry({ ...link.toObject(), playerId: player }),
  });
});

export const updateTeamPlayer = asyncHandler(async (req, res) => {
  const team = req.resource;
  const { playerId } = req.params;
  if (!mongoose.isValidObjectId(playerId)) {
    throw new ApiError(400, 'Invalid player ID.', 'INVALID_ID');
  }

  const link = await TeamPlayer.findOne({ teamId: team._id, playerId, isActive: true });
  if (!link) {
    throw new ApiError(404, 'Player not found in this team.', 'NOT_FOUND');
  }

  const player = await Player.findById(playerId);
  if (!player) {
    throw new ApiError(404, 'Player record not found.', 'NOT_FOUND');
  }

  const playerFields = ['name', 'role', 'battingStyle', 'bowlingStyle', 'nationality', 'jerseyNumber', 'bio'];
  let playerChanged = false;
  for (const field of playerFields) {
    if (req.body[field] !== undefined) {
      player[field] = req.body[field];
      playerChanged = true;
    }
  }
  if (playerChanged) {
    await player.save();
  }

  if (req.body.isCaptain === true) {
    await TeamPlayer.updateMany(
      { teamId: team._id, _id: { $ne: link._id }, isCaptain: true },
      { $set: { isCaptain: false } }
    );
    link.isCaptain = true;
  } else if (req.body.isCaptain === false) {
    link.isCaptain = false;
  }

  if (req.body.isWicketkeeper === true) {
    await TeamPlayer.updateMany(
      { teamId: team._id, _id: { $ne: link._id }, isWicketkeeper: true },
      { $set: { isWicketkeeper: false } }
    );
    link.isWicketkeeper = true;
  } else if (req.body.isWicketkeeper === false) {
    link.isWicketkeeper = false;
  }

  if (req.body.jerseyNumber !== undefined) {
    link.jerseyNumber = req.body.jerseyNumber;
  }
  await link.save();

  await recordAuditLog({
    req,
    action: 'team.player_update',
    resourceType: 'TeamPlayer',
    resourceId: link._id,
    summary: `Updated player ${player.name} in ${team.name}`,
    metadata: { fields: Object.keys(req.body) },
  });

  sendResponse(res, {
    message: 'Player updated successfully.',
    data: serializeRosterEntry({ ...link.toObject(), playerId: player }),
  });
});

export const removePlayerFromTeam = asyncHandler(async (req, res) => {
  const team = req.resource;
  const { playerId } = req.params;
  if (!mongoose.isValidObjectId(playerId)) {
    throw new ApiError(400, 'Invalid player ID.', 'INVALID_ID');
  }

  const link = await TeamPlayer.findOneAndUpdate(
    { teamId: team._id, playerId, isActive: true },
    { $set: { isActive: false, isCaptain: false, isWicketkeeper: false } },
    { new: true }
  );

  if (!link) {
    throw new ApiError(404, 'Player not found in this team.', 'NOT_FOUND');
  }

  await recordAuditLog({
    req,
    action: 'team.player_remove',
    resourceType: 'TeamPlayer',
    resourceId: link._id,
    summary: `Removed player ${playerId} from ${team.name}`,
  });

  sendResponse(res, {
    message: 'Player removed from squad.',
    data: { teamId: String(team._id), playerId },
  });
});
