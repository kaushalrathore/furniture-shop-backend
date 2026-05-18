import { Router } from 'express';

import { sendSuccess } from '@/common/http/response';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  return sendSuccess(res, {
    message: 'API healthy',
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
    },
  });
});
