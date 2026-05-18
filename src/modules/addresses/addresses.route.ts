import type { Request, Response } from 'express';
import { Router } from 'express';
import { z } from 'zod';

import { sendSuccess } from '@/common/http/response';
import { asyncHandler } from '@/common/utils/async-handler';
import { idParamSchema } from '@/common/validators/common';
import { prisma } from '@/database/prisma';
import { authenticate } from '@/shared/middleware/auth';
import { validateRequest } from '@/shared/middleware/validate';

const addressSchema = z.object({
  label: z.string().min(2),
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  phone: z.string().min(8).max(32),
  addressLine1: z.string().min(5),
  addressLine2: z.string().optional(),
  city: z.string().min(2),
  state: z.string().min(2),
  postalCode: z.string().min(2),
  country: z.string().min(2),
  isDefault: z.boolean().optional(),
});

export const addressesRouter = Router();
addressesRouter.use(authenticate);

addressesRouter.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user!.userId, deletedAt: null },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    return sendSuccess(res, {
      message: 'Addresses fetched successfully',
      data: addresses,
    });
  }),
);

addressesRouter.post(
  '/',
  validateRequest({ body: addressSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    if (req.body.isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user!.userId },
        data: { isDefault: false },
      });
    }

    const address = await prisma.address.create({
      data: {
        ...req.body,
        userId: req.user!.userId,
      },
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Address created successfully',
      data: address,
    });
  }),
);

addressesRouter.patch(
  '/:id',
  validateRequest({ params: idParamSchema, body: addressSchema.partial() }),
  asyncHandler(async (req: Request, res: Response) => {
    if (req.body.isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user!.userId },
        data: { isDefault: false },
      });
    }

    const address = await prisma.address.update({
      where: { id: req.params.id },
      data: req.body,
    });

    return sendSuccess(res, {
      message: 'Address updated successfully',
      data: address,
    });
  }),
);

addressesRouter.delete(
  '/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    await prisma.address.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date() },
    });

    return sendSuccess(res, {
      message: 'Address deleted successfully',
      data: null,
    });
  }),
);
