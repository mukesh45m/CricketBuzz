import { z } from 'zod';

export const pendingConductorsQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(50).optional().default(15),
});

export const conductorIdSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid conductor ID'),
});

export const rejectConductorSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(10, 'Rejection reason must be at least 10 characters')
    .max(300, 'Rejection reason cannot exceed 300 characters'),
});

export const adminUsersQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(50).optional().default(15),
  search: z.string().trim().max(100).optional().default(''),
  role: z.enum(['viewer', 'conductor']).optional(),
  status: z.enum(['active', 'blocked']).optional(),
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});
