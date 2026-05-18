# Architecture Notes

## Folder Structure

```text
src
├── app
├── common
│   ├── auth
│   ├── cache
│   ├── docs
│   ├── errors
│   ├── http
│   ├── storage
│   ├── types
│   ├── utils
│   └── validators
├── config
├── database
├── modules
│   ├── addresses
│   ├── auth
│   ├── cart
│   ├── categories
│   ├── coupons
│   ├── health
│   ├── orders
│   ├── payments
│   ├── products
│   ├── reviews
│   ├── uploads
│   ├── users
│   └── wishlist
├── routes
├── shared
│   ├── logging
│   └── middleware
├── tests
│   ├── integration
│   ├── setup
│   └── unit
└── types
```

## Architectural Choices

- Clean architecture direction with vertical feature modules and shared cross-cutting concerns.
- Repository and service layering demonstrated in the auth flow and reusable for other modules.
- Prisma for relational persistence, transactions, and optimized includes.
- Redis reserved for cache/session/event use cases.
- Centralized Zod validation, error handling, logging, and consistent API envelopes.
- Soft delete strategy via `deletedAt` on mutable business entities.
- JWT access plus persisted refresh-token rotation.
- Swagger/OpenAPI exposed at `/docs` and `/docs/openapi.json`.

## Production Recommendations

- Move payment processing to a provider SDK adapter and validate real webhook signatures.
- Offload uploads to S3-compatible object storage with presigned URLs for large assets.
- Add background jobs for email delivery, order events, stock alerts, and cache warming.
- Introduce observability with OpenTelemetry, metrics, health probes, and structured audit logs.
- Split product management and shopper APIs if write traffic and read traffic scale differently.
