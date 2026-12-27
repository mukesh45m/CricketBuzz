import { z } from 'zod';
import { PLAYER_ROLES } from '../utils/constants.js';

const hexColor = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Accent color must be a valid 6-digit hex code')
  .optional();

export const createTeamSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Team name must be at least 2 characters')
    .max(80, 'Team name cannot exceed 80 characters'),
  shortName: z
    .string()
    .trim()
    .min(2, 'Short name must be at least 2 characters')
    .max(6, 'Short name cannot exceed 6 characters')
    .transform((v) => v.toUpperCase()),
  city: z.string().trim().max(80).optional().default(''),
  homeVenue: z.string().trim().max(120).optional().default(''),
  description: z.string().trim().max(400).optional().default(''),
  accentColor: hexColor.default('#00E676'),
});

export const updateTeamSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    shortName: z
      .string()
      .trim()
      .min(2)
      .max(6)
      .transform((v) => v.toUpperCase())
      .optional(),
    city: z.string().trim().max(80).optional(),
    homeVenue: z.string().trim().max(120).optional(),
    description: z.string().trim().max(400).optional(),
    accentColor: hexColor,
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

export const listOwnTeamsQuerySchema = z.object({
  search: z.string().trim().max(100).optional().default(''),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const addTeamPlayerSchema = z.object({
  playerId: z.string().trim().optional(),
  name: z.string().trim().min(2).max(80).optional(),
  role: z.enum(Object.values(PLAYER_ROLES)).optional(),
  battingStyle: z.string().trim().max(60).optional().default('Right-hand bat'),
  bowlingStyle: z.string().trim().max(80).optional().default(''),
  nationality: z.string().trim().max(60).optional().default(''),
  jerseyNumber: z.coerce.number().int().min(0).max(999).nullable().optional().default(null),
  bio: z.string().trim().max(400).optional().default(''),
  isCaptain: z.boolean().optional().default(false),
  isWicketkeeper: z.boolean().optional().default(false),
}).refine(
  (data) => Boolean(data.playerId) || (Boolean(data.name) && Boolean(data.role)),
  { message: 'Provide either an existing playerId or a new player name and role.' }
);

export const updateTeamPlayerSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    role: z.enum(Object.values(PLAYER_ROLES)).optional(),
    battingStyle: z.string().trim().max(60).optional(),
    bowlingStyle: z.string().trim().max(80).optional(),
    nationality: z.string().trim().max(60).optional(),
    jerseyNumber: z.coerce.number().int().min(0).max(999).nullable().optional(),
    bio: z.string().trim().max(400).optional(),
    isCaptain: z.boolean().optional(),
    isWicketkeeper: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });
