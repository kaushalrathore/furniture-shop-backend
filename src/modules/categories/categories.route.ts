import type { Request, Response } from 'express';
import { Router } from 'express';
import { z } from 'zod';

import { sendSuccess } from '@/common/http/response';
import { asyncHandler } from '@/common/utils/async-handler';
import { idParamSchema, paginationSchema } from '@/common/validators/common';
import { prisma } from '@/database/prisma';
import { authenticate } from '@/shared/middleware/auth';
import { validateRequest } from '@/shared/middleware/validate';

const categorySchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2),
  description: z.string().optional(),
});

export const categoriesRouter = Router();

categoriesRouter.get(
  '/',
  validateRequest({ query: paginationSchema }),
  asyncHandler(async (_req: Request, res: Response) => {
    const categories = await prisma.category.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    return sendSuccess(res, {
      message: 'Categories fetched successfully',
      data: categories,
    });
  }),
);

categoriesRouter.get(
  '/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const category = await prisma.category.findFirst({
      where: { id: req.params.id, deletedAt: null },
      include: { products: true },
    });

    return sendSuccess(res, {
      message: 'Category fetched successfully',
      data: category,
    });
  }),
);

categoriesRouter.post(
  '/',
  authenticate,
  validateRequest({ body: categorySchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const category = await prisma.category.create({ data: req.body });
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Category created successfully',
      data: category,
    });
  }),
);

categoriesRouter.patch(
  '/:id',
  authenticate,
  validateRequest({ params: idParamSchema, body: categorySchema.partial() }),
  asyncHandler(async (req: Request, res: Response) => {
    const category = await prisma.category.update({
      where: { id: req.params.id },
      data: req.body,
    });
    return sendSuccess(res, {
      message: 'Category updated successfully',
      data: category,
    });
  }),
);

categoriesRouter.delete(
  '/:id',
  authenticate,
  validateRequest({ params: idParamSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    await prisma.category.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date() },
    });
    return sendSuccess(res, {
      message: 'Category deleted successfully',
      data: null,
    });
  }),
);
