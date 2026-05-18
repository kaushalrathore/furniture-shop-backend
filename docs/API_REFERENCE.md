# Furniture Ecommerce API Reference

Base URL: `/api/v1`

## Auth
- `POST /auth/register`
  Request body:
  `{ "firstName": "Ava", "lastName": "Perera", "email": "ava@example.com", "password": "StrongP@ssw0rd!", "phone": "+94771234567" }`
  Response: `201 Created`
- `POST /auth/login`
  Request body:
  `{ "email": "ava@example.com", "password": "StrongP@ssw0rd!" }`
  Response: `200 OK`
- `POST /auth/logout`
  Request body:
  `{ "refreshToken": "<jwt>" }`
  Response: `200 OK`
- `POST /auth/refresh-token`
  Request body:
  `{ "refreshToken": "<jwt>" }`
  Response: `200 OK`
- `POST /auth/forgot-password`
  Request body:
  `{ "email": "ava@example.com" }`
  Response: `200 OK`
- `POST /auth/reset-password`
  Request body:
  `{ "token": "<jwt>", "password": "NewStrongP@ss1" }`
  Response: `200 OK`
- `POST /auth/verify-email`
  Request body:
  `{ "token": "<jwt>" }`
  Response: `200 OK`
- `GET /auth/me`
  Headers: `Authorization: Bearer <token>`
  Response: `200 OK`

## Users
- `GET /users/profile`
- `PATCH /users/profile`
  Request body:
  `{ "firstName": "Ava", "lastName": "Fernando", "phone": "+94770000000" }`
- `DELETE /users/account`

## Products
- `GET /products`
  Query params: `page`, `limit`, `search`, `categoryId`, `minPrice`, `maxPrice`, `stockStatus`, `featured`, `sortBy`, `sortOrder`
- `GET /products/:id`
- `POST /products`
  Request body:
  `{ "name": "Nordic Oak Table", "slug": "nordic-oak-table", "description": "Solid oak dining table", "sku": "TBL-001", "price": 899.99, "compareAtPrice": 999.99, "stock": 30, "featured": true, "categoryId": "<uuid>", "imageUrls": ["https://cdn.example.com/table.jpg"] }`
- `PATCH /products/:id`
- `DELETE /products/:id`
- `GET /products/search`
- `GET /products/featured`
- `GET /products/new-arrivals`

## Categories
- `GET /categories`
- `GET /categories/:id`
- `POST /categories`
- `PATCH /categories/:id`
- `DELETE /categories/:id`

## Cart
- `GET /cart`
- `POST /cart/items`
  Request body:
  `{ "productId": "<uuid>", "quantity": 2 }`
- `PATCH /cart/items/:id`
  Request body:
  `{ "quantity": 3 }`
- `DELETE /cart/items/:id`
- `DELETE /cart/clear`

## Wishlist
- `GET /wishlist`
- `POST /wishlist/:productId`
- `DELETE /wishlist/:productId`

## Orders
- `GET /orders`
- `GET /orders/:id`
- `POST /orders`
  Request body:
  `{ "addressId": "<uuid>", "couponCode": "SUMMER25", "paymentMethod": "card", "notes": "Call before delivery", "items": [{ "productId": "<uuid>", "quantity": 1 }] }`
- `PATCH /orders/:id/status`
  Request body:
  `{ "status": "PROCESSING" }`
- `POST /orders/:id/cancel`

## Payments
- `POST /payments/create-intent`
  Request body:
  `{ "orderId": "<uuid>", "provider": "stripe" }`
- `POST /payments/webhook`
  Request body:
  `{ "providerPaymentId": "pi_123", "status": "SUCCEEDED", "signature": "replace-me" }`
- `GET /payments/:id/status`

## Reviews
- `GET /products/:id/reviews`
- `POST /products/:id/reviews`
  Request body:
  `{ "rating": 5, "title": "Beautiful piece", "comment": "Excellent finish and build quality." }`
- `PATCH /reviews/:id`
- `DELETE /reviews/:id`

## Coupons
- `POST /coupons/apply`
  Request body:
  `{ "code": "SUMMER25", "subtotal": 1200 }`
- `GET /coupons`
- `POST /coupons`
- `PATCH /coupons/:id`
- `DELETE /coupons/:id`

## Addresses
- `GET /addresses`
- `POST /addresses`
- `PATCH /addresses/:id`
- `DELETE /addresses/:id`

## Uploads
- `POST /uploads/image`
  Multipart field: `image`
- `POST /uploads/multiple`
  Multipart field: `images[]`

## Standard Response Shape
- Success:
  `{ "success": true, "message": "Request completed successfully", "data": {}, "meta": {} }`
- Error:
  `{ "success": false, "error": { "message": "Validation failed", "code": "VALIDATION_ERROR", "details": {} } }`
