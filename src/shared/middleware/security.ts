import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import { env } from '@/config/env';

export function securityMiddlewares() {
  return [
    helmet({
      crossOriginResourcePolicy: false,
      contentSecurityPolicy: false,
    }),
    rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      limit: env.RATE_LIMIT_MAX,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      message: {
        success: false,
        error: {
          message: 'Too many requests, please try again later',
          code: 'RATE_LIMITED',
        },
      },
    }),
  ];
}
