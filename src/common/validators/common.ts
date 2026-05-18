import { z } from 'zod';

export const uuidSchema = z.string().uuid();
export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  search: z.string().optional(),
});

export const idParamSchema = z.object({
  id: uuidSchema,
});

export const productIdParamSchema = z.object({
  productId: uuidSchema,
});
