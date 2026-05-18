import type { Request, Response } from 'express';
import { OrderStatus, PaymentProvider, PaymentStatus, Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';

import { sendSuccess } from '@/common/http/response';
import { asyncHandler } from '@/common/utils/async-handler';
import { idParamSchema, paginationSchema } from '@/common/validators/common';
import { prisma } from '@/database/prisma';
import { authenticate } from '@/shared/middleware/auth';
import { validateRequest } from '@/shared/middleware/validate';

const createOrderSchema = z.object({
  addressId: z.string().uuid(),
  couponCode: z.string().optional(),
  paymentMethod: z.enum(['card', 'cod']).default('card'),
  notes: z.string().max(500).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        quantity: z.coerce.number().int().min(1),
      }),
    )
    .min(1)
    .optional(),
});

const updateOrderStatusSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED']),
});

function buildOrderNumber() {
  return `ORD-${Date.now()}`;
}

export const ordersRouter = Router();
ordersRouter.use(authenticate);

ordersRouter.get(
  '/',
  validateRequest({ query: paginationSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const orders = await prisma.order.findMany({
      where: { userId: req.user!.userId, deletedAt: null },
      include: {
        items: true,
        payment: true,
        address: true,
        coupon: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, {
      message: 'Orders fetched successfully',
      data: orders,
    });
  }),
);

ordersRouter.get(
  '/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const order = await prisma.order.findFirst({
      where: { id: req.params.id, userId: req.user!.userId, deletedAt: null },
      include: {
        items: { include: { product: true } },
        payment: true,
        address: true,
        coupon: true,
      },
    });
    return sendSuccess(res, {
      message: 'Order fetched successfully',
      data: order,
    });
  }),
);

ordersRouter.post(
  '/',
  validateRequest({ body: createOrderSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const order = await prisma.$transaction(async (tx) => {
      const explicitItems = req.body.items;
      const cart = explicitItems
        ? null
        : await tx.cart.findUnique({
            where: { userId: req.user!.userId },
            include: { items: true },
          });

      const requestedItems = explicitItems ?? cart?.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      })) ?? [];

      const products = await tx.product.findMany({
        where: {
          id: { in: requestedItems.map((item: any) => item.productId) },
          deletedAt: null,
        },
      });

      const productMap = new Map(products.map((product) => [product.id, product]));
      let subtotal = 0;
      const orderItems = requestedItems.map((item: any) => {
        const product = productMap.get(item.productId)!;
        const unitPrice = Number(product.price);
        const totalPrice = unitPrice * item.quantity;
        subtotal += totalPrice;
        return {
          productId: product.id,
          productName: product.name,
          unitPrice: new Prisma.Decimal(unitPrice),
          quantity: item.quantity,
          totalPrice: new Prisma.Decimal(totalPrice),
        };
      });

      let couponRecord: { id: string } | null = null;
      let discount = 0;
      if (req.body.couponCode) {
        const coupon = await tx.coupon.findFirst({
          where: { code: req.body.couponCode.toUpperCase(), deletedAt: null, isActive: true },
        });
        if (coupon) {
          couponRecord = { id: coupon.id };
          const percentage = coupon.percentageOff ? Number(coupon.percentageOff) : 0;
          const amount = coupon.amountOff ? Number(coupon.amountOff) : 0;
          discount = percentage > 0 ? (subtotal * percentage) / 100 : amount;
        }
      }

      const shippingAmount = subtotal >= 500 ? 0 : 25;
      const taxAmount = subtotal * 0.08;
      const totalAmount = subtotal - discount + shippingAmount + taxAmount;

      const createdOrder = await tx.order.create({
        data: {
          orderNumber: buildOrderNumber(),
          userId: req.user!.userId,
          addressId: req.body.addressId,
          couponId: couponRecord?.id,
          status: OrderStatus.PENDING,
          subtotalAmount: new Prisma.Decimal(subtotal),
          discountAmount: new Prisma.Decimal(discount),
          shippingAmount: new Prisma.Decimal(shippingAmount),
          taxAmount: new Prisma.Decimal(taxAmount),
          totalAmount: new Prisma.Decimal(totalAmount),
          notes: req.body.notes,
          items: {
            create: orderItems,
          },
          payment: {
            create: {
              provider: req.body.paymentMethod === 'card' ? PaymentProvider.STRIPE : PaymentProvider.MANUAL,
              status: PaymentStatus.PENDING,
              amount: new Prisma.Decimal(totalAmount),
              currency: 'USD',
            },
          },
        },
        include: {
          items: true,
          payment: true,
          address: true,
        },
      });

      if (cart) {
        await tx.cartItem.deleteMany({
          where: { cartId: cart.id },
        });
      }

      return createdOrder;
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Order created successfully',
      data: order,
    });
  }),
);

ordersRouter.patch(
  '/:id/status',
  validateRequest({ params: idParamSchema, body: updateOrderStatusSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: {
        status: req.body.status,
        cancelledAt: req.body.status === 'CANCELLED' ? new Date() : null,
      },
    });
    return sendSuccess(res, {
      message: 'Order status updated successfully',
      data: order,
    });
  }),
);

ordersRouter.post(
  '/:id/cancel',
  validateRequest({ params: idParamSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: {
        status: OrderStatus.CANCELLED,
        cancelledAt: new Date(),
      },
    });
    return sendSuccess(res, {
      message: 'Order cancelled successfully',
      data: order,
    });
  }),
);
