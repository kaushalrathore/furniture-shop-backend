import type { Request, Response } from 'express';
import { PaymentStatus } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';

import { sendSuccess } from '@/common/http/response';
import { asyncHandler } from '@/common/utils/async-handler';
import { idParamSchema } from '@/common/validators/common';
import { env } from '@/config/env';
import { prisma } from '@/database/prisma';
import { authenticate } from '@/shared/middleware/auth';
import { validateRequest } from '@/shared/middleware/validate';

const createIntentSchema = z.object({
  orderId: z.string().uuid(),
  provider: z.enum(['stripe']).default('stripe'),
});

const webhookSchema = z.object({
  providerPaymentId: z.string().min(3),
  status: z.enum(['PENDING', 'REQUIRES_ACTION', 'SUCCEEDED', 'FAILED', 'REFUNDED']),
  signature: z.string().min(3),
});

export const paymentsRouter = Router();

paymentsRouter.post(
  '/create-intent',
  authenticate,
  validateRequest({ body: createIntentSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const payment = await prisma.payment.findFirst({
      where: {
        orderId: req.body.orderId,
        order: { userId: req.user!.userId },
      },
      include: { order: true },
    });

    const providerPaymentId = `pi_${Date.now()}`;
    const updatedPayment = await prisma.payment.update({
      where: { id: payment!.id },
      data: {
        providerPaymentId,
        metadata: {
          clientSecret: `secret_${providerPaymentId}`,
        },
      },
    });

    return sendSuccess(res, {
      message: 'Payment intent created successfully',
      data: updatedPayment,
    });
  }),
);

paymentsRouter.post(
  '/webhook',
  validateRequest({ body: webhookSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    if (req.body.signature !== env.PAYMENT_WEBHOOK_SECRET) {
      return res.status(401).json({
        success: false,
        error: {
          message: 'Invalid webhook signature',
          code: 'INVALID_WEBHOOK_SIGNATURE',
        },
      });
    }

    const payment = await prisma.payment.update({
      where: {
        providerPaymentId: req.body.providerPaymentId,
      },
      data: {
        status: req.body.status as PaymentStatus,
      },
    });

    if (req.body.status === 'SUCCEEDED') {
      await prisma.order.update({
        where: { id: payment.orderId },
        data: { status: 'CONFIRMED' },
      });
    }

    return sendSuccess(res, {
      message: 'Webhook processed successfully',
      data: payment,
    });
  }),
);

paymentsRouter.get(
  '/:id/status',
  authenticate,
  validateRequest({ params: idParamSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const payment = await prisma.payment.findFirst({
      where: {
        id: req.params.id,
        order: { userId: req.user!.userId },
      },
    });
    return sendSuccess(res, {
      message: 'Payment status fetched successfully',
      data: payment,
    });
  }),
);
