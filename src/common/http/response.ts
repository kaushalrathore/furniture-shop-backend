import type { Response } from 'express';

import type { ApiSuccessResponse, PaginationMeta } from '@/common/types/api';

export function sendSuccess<T>(
  res: Response,
  options: {
    statusCode?: number;
    message?: string;
    data: T;
    meta?: PaginationMeta | Record<string, unknown>;
  },
) {
  const payload: ApiSuccessResponse<T> = {
    success: true,
    message: options.message ?? 'Request completed successfully',
    data: options.data,
  };

  if (options.meta) {
    payload.meta = options.meta;
  }

  return res.status(options.statusCode ?? 200).json(payload);
}
