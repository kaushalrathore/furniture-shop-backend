import { env } from '@/config/env';

const authHeader = {
  bearerAuth: [],
};

export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'Furniture Ecommerce API',
    version: '1.0.0',
    description: 'Enterprise REST API for a modern furniture ecommerce backend.',
  },
  servers: [
    {
      url: `http://localhost:${env.PORT}${env.API_PREFIX}`,
      description: 'Local server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ApiSuccess: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Request completed successfully' },
          data: { type: 'object' },
          meta: { type: 'object' },
        },
      },
      ApiError: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              message: { type: 'string' },
              code: { type: 'string' },
              details: { type: 'object' },
            },
          },
        },
      },
    },
  },
  paths: {
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              example: {
                firstName: 'Ava',
                lastName: 'Perera',
                email: 'ava@example.com',
                password: 'StrongP@ssw0rd!',
                phone: '+94771234567',
              },
            },
          },
        },
        responses: {
          '201': { description: 'User registered successfully' },
          '409': { description: 'User already exists' },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate user and issue tokens',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              example: {
                email: 'ava@example.com',
                password: 'StrongP@ssw0rd!',
              },
            },
          },
        },
        responses: {
          '200': { description: 'Login successful' },
          '401': { description: 'Invalid credentials' },
        },
      },
    },
    '/products': {
      get: {
        tags: ['Products'],
        summary: 'List products',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 12 } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'categoryId', in: 'query', schema: { type: 'string' } },
          { name: 'minPrice', in: 'query', schema: { type: 'number' } },
          { name: 'maxPrice', in: 'query', schema: { type: 'number' } },
          { name: 'stockStatus', in: 'query', schema: { type: 'string', enum: ['in_stock', 'out_of_stock'] } },
          { name: 'sortBy', in: 'query', schema: { type: 'string', default: 'createdAt' } },
          { name: 'sortOrder', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'], default: 'desc' } },
        ],
        responses: {
          '200': { description: 'Products fetched successfully' },
        },
      },
      post: {
        tags: ['Products'],
        summary: 'Create product',
        security: [authHeader],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              example: {
                name: 'Nordic Oak Dining Table',
                slug: 'nordic-oak-dining-table',
                description: 'Solid oak dining table for modern interiors.',
                price: 899.99,
                compareAtPrice: 999.99,
                sku: 'TBL-NORDIC-001',
                stock: 24,
                featured: true,
                categoryId: 'category_uuid',
                imageUrls: ['https://cdn.example.com/products/table-1.jpg'],
              },
            },
          },
        },
        responses: {
          '201': { description: 'Product created successfully' },
        },
      },
    },
    '/orders': {
      post: {
        tags: ['Orders'],
        summary: 'Create order from cart or items',
        security: [authHeader],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              example: {
                addressId: 'address_uuid',
                paymentMethod: 'card',
                couponCode: 'SUMMER25',
                items: [
                  { productId: 'product_uuid', quantity: 2 },
                ],
              },
            },
          },
        },
        responses: {
          '201': { description: 'Order created successfully' },
        },
      },
    },
  },
};
