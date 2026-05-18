import { randomUUID } from 'node:crypto';

import pinoHttp from 'pino-http';

import { logger } from '@/shared/logging/logger';

export function requestLogger() {
  return pinoHttp({
    logger,
    genReqId: (req) => req.headers['x-request-id']?.toString() ?? randomUUID(),
    customSuccessMessage: (req, res) => `${req.method} ${req.url} ${res.statusCode}`,
    customErrorMessage: (req, res) => `${req.method} ${req.url} ${res.statusCode}`,
  });
}
