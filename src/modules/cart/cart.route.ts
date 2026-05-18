import type { Request, Response } from 'express';
import { Router } from 'express';
import { z } from 'zod';

import { sendSuccess } from '@/common/http/response';
import { asyncHandler } from '@/common/utils/async-handler';
import { idParamSchema } from '@/common/validators/common';
import { prisma } from '@/database/prisma';
import { authenticate } from '@/shared/middleware/auth';
import { validateRequest } from '@/shared/middleware/validate';

const cartItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.coerce.number().int().min(1).max(20),
});

const updateCartItemSchema = z.object({
  quantity: z.coerce.number().int().min(1).max(20),
});

async function getCart(userId: string) {
  return prisma.cart.upsert({
    where: { userId },
    update: {},
    create: { userId },
    include: {
      items: {
        include: {
          product: {
            include: { images: true, category: true },
          },
        },
      },
    },
  });
}

export const cartRouter = Router();
cartRouter.use(authenticate);

cartRouter.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const cart = await getCart(req.user!.userId);
    return sendSuccess(res, {
      message: 'Cart fetched successfully',
      data: cart,
    });
  }),
);

cartRouter.post(
  '/items',
  validateRequest({ body: cartItemSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const cart = await getCart(req.user!.userId);
    await prisma.cartItem.upsert({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId: req.body.productId,
        },
      },
      update: {
        quantity: { increment: req.body.quantity },
      },
      create: {
        cartId: cart.id,
        productId: req.body.productId,
        quantity: req.body.quantity,
      },
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Item added to cart successfully',
      data: await getCart(req.user!.userId),
    });
  }),
);

cartRouter.patch(
  '/items/:id',
  validateRequest({ params: idParamSchema, body: updateCartItemSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    await prisma.cartItem.update({
      where: { id: req.params.id },
      data: { quantity: req.body.quantity },
    });

    return sendSuccess(res, {
      message: 'Cart item updated successfully',
      data: await getCart(req.user!.userId),
    });
  }),
);

cartRouter.delete(
  '/items/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    await prisma.cartItem.delete({
      where: { id: req.params.id },
    });

    return sendSuccess(res, {
      message: 'Cart item removed successfully',
      data: await getCart(req.user!.userId),
    });
  }),
);

cartRouter.delete(
  '/clear',
  asyncHandler(async (req: Request, res: Response) => {
    const cart = await getCart(req.user!.userId);
    await prisma.cartItem.deleteMany({
      where: { cartId: cart.id },
    });
    return sendSuccess(res, {
      message: 'Cart cleared successfully',
      data: await getCart(req.user!.userId),
    });
  }),
);
