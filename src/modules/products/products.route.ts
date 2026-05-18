import type { Request, Response } from 'express';
import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';

import { sendSuccess } from '@/common/http/response';
import { asyncHandler } from '@/common/utils/async-handler';
import { buildPaginationMeta, parsePagination } from '@/common/utils/pagination';
import { idParamSchema, paginationSchema } from '@/common/validators/common';
import { prisma } from '@/database/prisma';
import { authenticate } from '@/shared/middleware/auth';
import { validateRequest } from '@/shared/middleware/validate';

const productSchema = z.object({
  name: z.string().min(3),
  slug: z.string().min(3),
  description: z.string().min(10),
  sku: z.string().min(3),
  price: z.coerce.number().positive(),
  compareAtPrice: z.coerce.number().positive().optional(),
  stock: z.coerce.number().int().min(0),
  featured: z.boolean().optional(),
  status: z.enum(['DRAFT', 'ACTIVE', 'ARCHIVED']).optional(),
  categoryId: z.string().uuid(),
  imageUrls: z.array(z.string().url()).default([]),
});

const productListSchema = paginationSchema.extend({
  categoryId: z.string().uuid().optional(),
  minPrice: z.coerce.number().positive().optional(),
  maxPrice: z.coerce.number().positive().optional(),
  stockStatus: z.enum(['in_stock', 'out_of_stock']).optional(),
  featured: z.coerce.boolean().optional(),
});

class ProductRepository {
  async list(query: z.infer<typeof productListSchema>) {
    const pagination = parsePagination(query);
    const where: Prisma.ProductWhereInput = {
      deletedAt: null,
      status: 'ACTIVE',
    };

    if (query.categoryId) {
      where.categoryId = query.categoryId;
    }

    if (typeof query.featured === 'boolean') {
      where.featured = query.featured;
    }

    if (query.stockStatus === 'in_stock') {
      where.stock = { gt: 0 };
    }

    if (query.stockStatus === 'out_of_stock') {
      where.stock = { lte: 0 };
    }

    if (query.minPrice || query.maxPrice) {
      where.price = {
        gte: query.minPrice,
        lte: query.maxPrice,
      };
    }

    if (pagination.search) {
      where.OR = [
        { name: { contains: pagination.search, mode: 'insensitive' } },
        { description: { contains: pagination.search, mode: 'insensitive' } },
        { sku: { contains: pagination.search, mode: 'insensitive' } },
      ];
    }

    const [products, total] = await prisma.$transaction([
      prisma.product.findMany({
        where,
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: { [pagination.sortBy]: pagination.sortOrder } as Prisma.ProductOrderByWithRelationInput,
        include: {
          category: true,
          images: { orderBy: { sortOrder: 'asc' } },
          reviews: true,
        },
      }),
      prisma.product.count({ where }),
    ]);

    return {
      products,
      meta: buildPaginationMeta(total, pagination.page, pagination.limit),
    };
  }

  getById(id: string) {
    return prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
        reviews: {
          where: { deletedAt: null },
          include: { user: true },
        },
      },
    });
  }

  async create(payload: z.infer<typeof productSchema>) {
    return prisma.product.create({
      data: {
        name: payload.name,
        slug: payload.slug,
        description: payload.description,
        sku: payload.sku,
        price: new Prisma.Decimal(payload.price),
        compareAtPrice: payload.compareAtPrice ? new Prisma.Decimal(payload.compareAtPrice) : undefined,
        stock: payload.stock,
        featured: payload.featured ?? false,
        status: payload.status ?? 'ACTIVE',
        categoryId: payload.categoryId,
        images: {
          create: payload.imageUrls.map((url, index) => ({
            url,
            sortOrder: index,
          })),
        },
      },
      include: {
        category: true,
        images: true,
      },
    });
  }

  async update(id: string, payload: Partial<z.infer<typeof productSchema>>) {
    return prisma.$transaction(async (tx) => {
      if (payload.imageUrls) {
        await tx.productImage.deleteMany({ where: { productId: id } });
      }

      return tx.product.update({
        where: { id },
        data: {
          name: payload.name,
          slug: payload.slug,
          description: payload.description,
          sku: payload.sku,
          price: payload.price ? new Prisma.Decimal(payload.price) : undefined,
          compareAtPrice: payload.compareAtPrice ? new Prisma.Decimal(payload.compareAtPrice) : undefined,
          stock: payload.stock,
          featured: payload.featured,
          status: payload.status,
          categoryId: payload.categoryId,
          images: payload.imageUrls
            ? {
                create: payload.imageUrls.map((url, index) => ({
                  url,
                  sortOrder: index,
                })),
              }
            : undefined,
        },
        include: { category: true, images: true },
      });
    });
  }
}

const repository = new ProductRepository();
export const productsRouter = Router();

productsRouter.get(
  '/',
  validateRequest({ query: productListSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await repository.list(req.query as unknown as z.infer<typeof productListSchema>);
    return sendSuccess(res, {
      message: 'Products fetched successfully',
      data: result.products,
      meta: result.meta,
    });
  }),
);

productsRouter.get(
  '/search',
  validateRequest({ query: productListSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await repository.list(req.query as unknown as z.infer<typeof productListSchema>);
    return sendSuccess(res, {
      message: 'Product search completed successfully',
      data: result.products,
      meta: result.meta,
    });
  }),
);

productsRouter.get(
  '/featured',
  asyncHandler(async (_req: Request, res: Response) => {
    const result = await repository.list({ featured: true });
    return sendSuccess(res, {
      message: 'Featured products fetched successfully',
      data: result.products,
      meta: result.meta,
    });
  }),
);

productsRouter.get(
  '/new-arrivals',
  asyncHandler(async (_req: Request, res: Response) => {
    const result = await repository.list({ sortBy: 'createdAt', sortOrder: 'desc' });
    return sendSuccess(res, {
      message: 'New arrivals fetched successfully',
      data: result.products,
      meta: result.meta,
    });
  }),
);

productsRouter.get(
  '/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as z.infer<typeof idParamSchema>;
    const product = await repository.getById(id);
    return sendSuccess(res, {
      message: 'Product fetched successfully',
      data: product,
    });
  }),
);

productsRouter.post(
  '/',
  authenticate,
  validateRequest({ body: productSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const product = await repository.create(req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Product created successfully',
      data: product,
    });
  }),
);

productsRouter.patch(
  '/:id',
  authenticate,
  validateRequest({ params: idParamSchema, body: productSchema.partial() }),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as z.infer<typeof idParamSchema>;
    const product = await repository.update(id, req.body);
    return sendSuccess(res, {
      message: 'Product updated successfully',
      data: product,
    });
  }),
);

productsRouter.delete(
  '/:id',
  authenticate,
  validateRequest({ params: idParamSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as z.infer<typeof idParamSchema>;
    await prisma.product.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'ARCHIVED' },
    });
    return sendSuccess(res, {
      message: 'Product deleted successfully',
      data: null,
    });
  }),
);
