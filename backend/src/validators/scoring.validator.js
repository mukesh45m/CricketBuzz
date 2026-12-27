import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

const DISMISSAL_TYPES = [
  'bowled',
  'caught',
  'lbw',
  'run_out',
  'stumped',
  'hit_wicket',
  'retired_out',
  'obstructing_field',
  'hit_twice',
  'timed_out',
];

export const updateActivePlayersSchema = z
  .object({
    strikerId: objectId.optional(),
    nonStrikerId: objectId.optional(),
    bowlerId: objectId.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one player to update.',
  })
  .refine(
    (data) => !data.strikerId || !data.nonStrikerId || data.strikerId !== data.nonStrikerId,
    { message: 'Striker and non-striker must be different players.' }
  );

export const recordDeliverySchema = z
  .object({
    strikerId: objectId.optional(),
    nonStrikerId: objectId.optional(),
    bowlerId: objectId.optional(),
    runsOffBat: z.coerce.number().int().min(0).max(6).default(0),
    extraType: z
      .enum(['none', 'wide', 'no_ball', 'bye', 'leg_bye', 'penalty'])
      .default('none'),
    extraRuns: z.coerce.number().int().min(0).max(10).default(0),
    penaltyRuns: z.coerce.number().int().min(0).max(10).default(0),
    wicket: z
      .object({
        isWicket: z.boolean().default(false),
        dismissalType: z.enum(DISMISSAL_TYPES).nullable().optional().default(null),
        dismissedPlayerId: objectId.nullable().optional().default(null),
        fielderId: objectId.nullable().optional().default(null),
        crossedOnDismissal: z.boolean().optional().default(false),
      })
      .optional()
      .default({ isWicket: false }),
    commentaryText: z.string().trim().max(400).optional().default(''),
  })
  .refine(
    (data) => !data.wicket?.isWicket || Boolean(data.wicket.dismissalType),
    {
      path: ['wicket', 'dismissalType'],
      message: 'Dismissal type is required when recording a wicket.',
    }
  )
  .refine(
    (data) => !['bye', 'leg_bye'].includes(data.extraType) || data.extraRuns >= 1,
    {
      path: ['extraRuns'],
      message: 'Byes and leg-byes require at least 1 extra run.',
    }
  );

export const startSecondInningsSchema = z
  .object({
    strikerId: objectId.optional(),
    nonStrikerId: objectId.optional(),
    bowlerId: objectId.optional(),
  })
  .default({});

export const addCommentarySchema = z.object({
  text: z.string().trim().min(2, 'Commentary text is required').max(500),
  type: z.enum(['manual', 'milestone']).optional().default('manual'),
});
