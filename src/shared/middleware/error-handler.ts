import type { NextFunction, Request, Response } from 'express';

import { Prisma } from '@prisma/client';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import { ZodError } from 'zod';

import { AppError } from '@/common/errors/app-error';
import { logger } from '@/shared/logging/logger';

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  logger.error(
    {
      err,
      method: req.method,
      url: req.originalUrl,
      requestId: (req as Request & { id?: string }).id,
    },
    'Unhandled request error',
  );

  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Validation failed',
        code: 'VALIDATION_ERROR',
        details: err.flatten(),
      },
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        message: err.message,
        code: err.code,
        details: err.details,
      },
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Database operation failed',
        code: err.code,
        details: err.meta,
      },
    });
  }

  if (err instanceof TokenExpiredError || err instanceof JsonWebTokenError) {
    return res.status(401).json({
      success: false,
      error: {
        message: 'Authentication token is invalid or expired',
        code: 'INVALID_TOKEN',
      },
    });
  }

  return res.status(500).json({
    success: false,
    error: {
      message: 'Internal server error',
      code: 'INTERNAL_SERVER_ERROR',
    },
  });
}
