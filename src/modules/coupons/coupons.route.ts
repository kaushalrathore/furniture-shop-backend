import type { Request, Response } from 'express';
import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';

import { sendSuccess } from '@/common/http/response';
import { asyncHandler } from '@/common/utils/async-handler';
import { idParamSchema } from '@/common/validators/common';
import { prisma } from '@/database/prisma';
import { authenticate } from '@/shared/middleware/auth';
import { validateRequest } from '@/shared/middleware/validate';

const couponSchema = z.object({
  code: z.string().min(3).max(32),
  description: z.string().optional(),
  percentageOff: z.coerce.number().positive().max(100).optional(),
  amountOff: z.coerce.number().positive().optional(),
  minimumAmount: z.coerce.number().positive().optional(),
  maximumDiscount: z.coerce.number().positive().optional(),
  startsAt: z.string().datetime().optional(),
  expiresAt: z.string().datetime().optional(),
  usageLimit: z.coerce.number().int().positive().optional(),
  isActive: z.boolean().optional(),
});

const applyCouponSchema = z.object({
  code: z.string().min(3),
  subtotal: z.coerce.number().positive(),
});

function mapCouponPayload(payload: z.infer<typeof couponSchema>) {
  return {
    ...payload,
    percentageOff: payload.percentageOff ? new Prisma.Decimal(payload.percentageOff) : undefined,
    amountOff: payload.amountOff ? new Prisma.Decimal(payload.amountOff) : undefined,
    minimumAmount: payload.minimumAmount ? new Prisma.Decimal(payload.minimumAmount) : undefined,
    maximumDiscount: payload.maximumDiscount ? new Prisma.Decimal(payload.maximumDiscount) : undefined,
    startsAt: payload.startsAt ? new Date(payload.startsAt) : undefined,
    expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : undefined,
    code: payload.code.toUpperCase(),
  };
}

function mapPartialCouponPayload(payload: Partial<z.infer<typeof couponSchema>>) {
  return {
    code: payload.code?.toUpperCase(),
    description: payload.description,
    percentageOff:
      payload.percentageOff !== undefined ? new Prisma.Decimal(payload.percentageOff) : undefined,
    amountOff: payload.amountOff !== undefined ? new Prisma.Decimal(payload.amountOff) : undefined,
    minimumAmount:
      payload.minimumAmount !== undefined ? new Prisma.Decimal(payload.minimumAmount) : undefined,
    maximumDiscount:
      payload.maximumDiscount !== undefined ? new Prisma.Decimal(payload.maximumDiscount) : undefined,
    startsAt: payload.startsAt ? new Date(payload.startsAt) : undefined,
    expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : undefined,
    usageLimit: payload.usageLimit,
    isActive: payload.isActive,
  };
}

export const couponsRouter = Router();

couponsRouter.post(
  '/apply',
  validateRequest({ body: applyCouponSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const coupon = await prisma.coupon.findFirst({
      where: {
        code: req.body.code.toUpperCase(),
        isActive: true,
        deletedAt: null,
      },
    });

    let discount = 0;
    if (coupon) {
      const subtotal = req.body.subtotal;
      const percentageOff = coupon.percentageOff ? Number(coupon.percentageOff) : 0;
      const amountOff = coupon.amountOff ? Number(coupon.amountOff) : 0;
      discount = percentageOff > 0 ? (subtotal * percentageOff) / 100 : amountOff;
      if (coupon.maximumDiscount) {
        discount = Math.min(discount, Number(coupon.maximumDiscount));
      }
    }

    return sendSuccess(res, {
      message: 'Coupon evaluated successfully',
      data: {
        coupon,
        discount,
      },
    });
  }),
);

couponsRouter.get(
  '/',
  authenticate,
  asyncHandler(async (_req: Request, res: Response) => {
    const coupons = await prisma.coupon.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, {
      message: 'Coupons fetched successfully',
      data: coupons,
    });
  }),
);

couponsRouter.post(
  '/',
  authenticate,
  validateRequest({ body: couponSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const coupon = await prisma.coupon.create({
      data: mapCouponPayload(req.body),
    });
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Coupon created successfully',
      data: coupon,
    });
  }),
);

couponsRouter.patch(
  '/:id',
  authenticate,
  validateRequest({ params: idParamSchema, body: couponSchema.partial() }),
  asyncHandler(async (req: Request, res: Response) => {
    const coupon = await prisma.coupon.update({
      where: { id: req.params.id },
      data: mapPartialCouponPayload(req.body),
    });
    return sendSuccess(res, {
      message: 'Coupon updated successfully',
      data: coupon,
    });
  }),
);

couponsRouter.delete(
  '/:id',
  authenticate,
  validateRequest({ params: idParamSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    await prisma.coupon.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date(), isActive: false },
    });
    return sendSuccess(res, {
      message: 'Coupon deleted successfully',
      data: null,
    });
  }),
);
