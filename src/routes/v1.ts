import { Router } from 'express';

import { addressesRouter } from '@/modules/addresses/addresses.route';
import { authRouter } from '@/modules/auth/auth.route';
import { cartRouter } from '@/modules/cart/cart.route';
import { categoriesRouter } from '@/modules/categories/categories.route';
import { couponsRouter } from '@/modules/coupons/coupons.route';
import { healthRouter } from '@/modules/health/health.route';
import { ordersRouter } from '@/modules/orders/orders.route';
import { paymentsRouter } from '@/modules/payments/payments.route';
import { productsRouter } from '@/modules/products/products.route';
import { reviewsRouter } from '@/modules/reviews/reviews.route';
import { uploadsRouter } from '@/modules/uploads/uploads.route';
import { usersRouter } from '@/modules/users/users.route';
import { wishlistRouter } from '@/modules/wishlist/wishlist.route';

export const routerV1 = Router();

routerV1.use('/health', healthRouter);
routerV1.use('/auth', authRouter);
routerV1.use('/users', usersRouter);
routerV1.use('/products', productsRouter);
routerV1.use('/categories', categoriesRouter);
routerV1.use('/cart', cartRouter);
routerV1.use('/wishlist', wishlistRouter);
routerV1.use('/orders', ordersRouter);
routerV1.use('/payments', paymentsRouter);
routerV1.use('/', reviewsRouter);
routerV1.use('/coupons', couponsRouter);
routerV1.use('/addresses', addressesRouter);
routerV1.use('/uploads', uploadsRouter);
