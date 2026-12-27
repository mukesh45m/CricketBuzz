import { z } from 'zod';
import { MATCH_FORMATS, MATCH_STATUS } from '../utils/constants.js';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

export const listOwnMatchesQuerySchema = z.object({
  status: z
    .enum([...Object.values(MATCH_STATUS), 'all', 'active'])
    .optional()
    .default('all'),
  format: z.enum([...Object.values(MATCH_FORMATS), 'all']).optional().default('all'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const createMatchSchema = z
  .object({
    title: z.string().trim().max(160).optional().default(''),
    seriesName: z.string().trim().max(120).optional().default('Independent Fixture'),
    teamAId: objectId,
    teamBId: objectId,
    format: z.enum(Object.values(MATCH_FORMATS)),
    oversPerInnings: z.coerce.number().int().min(1).max(150).optional(),
    matchDate: z.string().min(1, 'Match date is required').refine(
      (v) => !Number.isNaN(new Date(v).getTime()),
      'Invalid match date'
    ),
    venue: z.string().trim().min(2, 'Venue is required').max(160),
    isFeatured: z.boolean().optional().default(false),
  })
  .refine((data) => data.teamAId !== data.teamBId, {
    path: ['teamBId'],
    message: 'Team A and Team B must be different teams.',
  })
  .refine(
    (data) => data.format !== MATCH_FORMATS.CUSTOM || Boolean(data.oversPerInnings),
    {
      path: ['oversPerInnings'],
      message: 'Custom format requires oversPerInnings (1–150).',
    }
  );

export const updateMatchSchema = z
  .object({
    title: z.string().trim().max(160).optional(),
    seriesName: z.string().trim().max(120).optional(),
    format: z.enum(Object.values(MATCH_FORMATS)).optional(),
    oversPerInnings: z.coerce.number().int().min(1).max(150).optional(),
    matchDate: z
      .string()
      .refine((v) => !Number.isNaN(new Date(v).getTime()), 'Invalid match date')
      .optional(),
    venue: z.string().trim().min(2).max(160).optional(),
    isFeatured: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });

export const setPlayingXISchema = z.object({
  teamA: z
    .array(objectId)
    .min(2, 'Select at least 2 players for Team A')
    .max(11, 'Playing XI cannot exceed 11 players')
    .refine((arr) => new Set(arr).size === arr.length, 'Duplicate players in Team A XI'),
  teamB: z
    .array(objectId)
    .min(2, 'Select at least 2 players for Team B')
    .max(11, 'Playing XI cannot exceed 11 players')
    .refine((arr) => new Set(arr).size === arr.length, 'Duplicate players in Team B XI'),
});

export const conductTossSchema = z.object({
  winnerTeamId: objectId,
  decision: z.enum(['bat', 'bowl']),
});

export const startMatchSchema = z
  .object({
    strikerId: objectId.optional(),
    nonStrikerId: objectId.optional(),
    bowlerId: objectId.optional(),
  })
  .default({});

export const pauseMatchSchema = z
  .object({
    reason: z.string().trim().max(200).optional().default(''),
  })
  .default({});

export const completeMatchSchema = z.object({
  winnerTeamId: objectId.nullable().optional().default(null),
  resultType: z.enum(['win_runs', 'win_wickets', 'tie', 'draw', 'no_result']),
  summary: z.string().trim().min(3, 'Result summary is required').max(240),
});
