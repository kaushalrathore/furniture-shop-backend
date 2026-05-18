import type { NextFunction, Request, Response } from 'express';

import { UnauthorizedError } from '@/common/errors/app-error';
import { verifyAccessToken } from '@/common/auth/jwt';

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.replace('Bearer ', '') : undefined;

  if (!token) {
    next(new UnauthorizedError('Access token is required'));
    return;
  }

  const payload = verifyAccessToken(token);
  req.user = {
    userId: payload.userId,
    email: payload.email,
    tokenVersion: payload.tokenVersion,
  };
  next();
}
