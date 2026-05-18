import type { Request, Response } from 'express';
import { Router } from 'express';
import { z } from 'zod';

import { prisma } from '@/database/prisma';
import { authenticate } from '@/shared/middleware/auth';
import { validateRequest } from '@/shared/middleware/validate';
import { asyncHandler } from '@/common/utils/async-handler';
import { NotFoundError } from '@/common/errors/app-error';
import { sendSuccess } from '@/common/http/response';

const updateProfileSchema = z.object({
  firstName: z.string().min(2).optional(),
  lastName: z.string().min(2).optional(),
  phone: z.string().min(8).max(32).optional(),
});

export const usersRouter = Router();

usersRouter.get(
  '/profile',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const user = await prisma.user.findFirst({
      where: { id: req.user!.userId, deletedAt: null },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return sendSuccess(res, {
      message: 'Profile fetched successfully',
      data: user,
    });
  }),
);

usersRouter.patch(
  '/profile',
  authenticate,
  validateRequest({ body: updateProfileSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data: req.body,
    });

    return sendSuccess(res, {
      message: 'Profile updated successfully',
      data: user,
    });
  }),
);

usersRouter.delete(
  '/account',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: req.user!.userId },
        data: {
          deletedAt: new Date(),
          email: `deleted-${Date.now()}-${req.user!.email}`,
        },
      }),
      prisma.refreshToken.updateMany({
        where: { userId: req.user!.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return sendSuccess(res, {
      message: 'Account deleted successfully',
      data: null,
    });
  }),
);
