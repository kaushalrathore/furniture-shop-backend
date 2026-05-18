# Furniture Ecommerce Backend

Production-oriented backend scaffold for a modern furniture ecommerce platform built with Node.js, TypeScript, Express, PostgreSQL, Prisma, Redis, JWT authentication, Docker, and modular clean architecture.

## Quick Start

1. Copy `.env.example` to `.env`
2. Install dependencies with `npm install`
3. Generate Prisma client with `npx prisma generate`
4. Start infrastructure with `docker compose up -d postgres redis`
5. Run migrations with `npx prisma migrate dev`
6. Start the API with `npm run dev`

## Documentation

- Architecture notes: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Endpoint reference: [docs/API_REFERENCE.md](docs/API_REFERENCE.md)
- Interactive docs: `/docs`
- OpenAPI JSON: `/docs/openapi.json`

## Stack

- Express 4 + TypeScript strict mode
- Prisma ORM + PostgreSQL
- Redis cache/session foundation
- JWT access/refresh authentication
- Zod validation
- Pino request logging
- Centralized error handling
- Docker and GitHub Actions CI
