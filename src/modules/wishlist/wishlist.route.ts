import type { Request, Response } from 'express';
import { Router } from 'express';
import { z } from 'zod';

import { sendSuccess } from '@/common/http/response';
import { asyncHandler } from '@/common/utils/async-handler';
import { productIdParamSchema } from '@/common/validators/common';
import { prisma } from '@/database/prisma';
import { authenticate } from '@/shared/middleware/auth';
import { validateRequest } from '@/shared/middleware/validate';

export const wishlistRouter = Router();
wishlistRouter.use(authenticate);

wishlistRouter.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const wishlist = await prisma.wishlist.findMany({
      where: { userId: req.user!.userId },
      include: {
        product: {
          include: { images: true, category: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return sendSuccess(res, {
      message: 'Wishlist fetched successfully',
      data: wishlist,
    });
  }),
);

wishlistRouter.post(
  '/:productId',
  validateRequest({ params: productIdParamSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const { productId } = req.params as z.infer<typeof productIdParamSchema>;
    const item = await prisma.wishlist.upsert({
      where: {
        userId_productId: {
          userId: req.user!.userId,
          productId,
        },
      },
      update: {},
      create: {
        userId: req.user!.userId,
        productId,
      },
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Product added to wishlist successfully',
      data: item,
    });
  }),
);

wishlistRouter.delete(
  '/:productId',
  validateRequest({ params: productIdParamSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const { productId } = req.params as z.infer<typeof productIdParamSchema>;
    await prisma.wishlist.delete({
      where: {
        userId_productId: {
          userId: req.user!.userId,
          productId,
        },
      },
    });

    return sendSuccess(res, {
      message: 'Product removed from wishlist successfully',
      data: null,
    });
  }),
);
