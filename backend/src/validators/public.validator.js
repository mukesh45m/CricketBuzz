import { z } from 'zod';
import { MATCH_FORMATS, MATCH_STATUS } from '../utils/constants.js';

export const listMatchesQuerySchema = z.object({
  status: z
    .enum([
      MATCH_STATUS.LIVE,
      MATCH_STATUS.PAUSED,
      MATCH_STATUS.UPCOMING,
      MATCH_STATUS.TOSS_DONE,
      MATCH_STATUS.COMPLETED,
      MATCH_STATUS.CANCELLED,
      'all',
      'active',
    ])
    .optional()
    .default('all'),
  format: z.enum([...Object.values(MATCH_FORMATS), 'all']).optional().default('all'),
  series: z.string().trim().max(120).optional().default(''),
  search: z.string().trim().max(100).optional().default(''),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const listTeamsQuerySchema = z.object({
  search: z.string().trim().max(100).optional().default(''),
  popular: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform((v) => v === true || v === 'true' || v === '1'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});
