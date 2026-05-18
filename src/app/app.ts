import cookieParser from 'cookie-parser';
import express from 'express';

import { docsRouter } from '@/common/docs/swagger.route';
import { env } from '@/config/env';
import { routerV1 } from '@/routes/v1';
import { apiCompression } from '@/shared/middleware/compression';
import { corsMiddleware } from '@/shared/middleware/cors';
import { errorHandler } from '@/shared/middleware/error-handler';
import { notFoundHandler } from '@/shared/middleware/not-found';
import { requestLogger } from '@/shared/middleware/request-logger';
import { securityMiddlewares } from '@/shared/middleware/security';

export function createApp() {
  const app = express();

  app.use(requestLogger());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  app.use(securityMiddlewares());
  app.use(corsMiddleware());
  app.use(apiCompression());

  app.get('/healthz', (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'Service is healthy',
      data: { status: 'ok' },
    });
  });

  if (env.ENABLE_SWAGGER) {
    app.use('/docs', docsRouter);
  }

  app.use(env.API_PREFIX, routerV1);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
