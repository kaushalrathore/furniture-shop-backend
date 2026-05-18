import type { Request, Response } from 'express';
import { Router } from 'express';
import { z } from 'zod';

import { sendSuccess } from '@/common/http/response';
import { asyncHandler } from '@/common/utils/async-handler';
import { idParamSchema } from '@/common/validators/common';
import { prisma } from '@/database/prisma';
import { authenticate } from '@/shared/middleware/auth';
import { validateRequest } from '@/shared/middleware/validate';

const productIdSchema = z.object({
  id: z.string().uuid(),
});

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().min(2).max(120).optional(),
  comment: z.string().min(5).max(1000).optional(),
});

export const reviewsRouter = Router();

reviewsRouter.get(
  '/products/:id/reviews',
  validateRequest({ params: productIdSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as z.infer<typeof productIdSchema>;
    const reviews = await prisma.review.findMany({
      where: { productId: id, deletedAt: null },
      include: { user: true },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, {
      message: 'Reviews fetched successfully',
      data: reviews,
    });
  }),
);

reviewsRouter.post(
  '/products/:id/reviews',
  authenticate,
  validateRequest({ params: productIdSchema, body: reviewSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as z.infer<typeof productIdSchema>;
    const review = await prisma.review.upsert({
      where: {
        userId_productId: {
          userId: req.user!.userId,
          productId: id,
        },
      },
      update: req.body,
      create: {
        ...req.body,
        userId: req.user!.userId,
        productId: id,
      },
    });
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Review saved successfully',
      data: review,
    });
  }),
);

reviewsRouter.patch(
  '/reviews/:id',
  authenticate,
  validateRequest({ params: idParamSchema, body: reviewSchema.partial() }),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as z.infer<typeof idParamSchema>;
    const review = await prisma.review.update({
      where: { id },
      data: req.body,
    });
    return sendSuccess(res, {
      message: 'Review updated successfully',
      data: review,
    });
  }),
);

reviewsRouter.delete(
  '/reviews/:id',
  authenticate,
  validateRequest({ params: idParamSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as z.infer<typeof idParamSchema>;
    await prisma.review.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return sendSuccess(res, {
      message: 'Review deleted successfully',
      data: null,
    });
  }),
);
