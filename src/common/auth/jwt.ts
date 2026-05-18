import jwt from 'jsonwebtoken';

import { env } from '@/config/env';
import type { AuthUser, JwtPayload } from '@/common/auth/auth.types';

function signJwt(
  payload: JwtPayload,
  secret: string,
  expiresIn: string,
) {
  return jwt.sign(payload, secret as string, {
    expiresIn: expiresIn as jwt.SignOptions['expiresIn'],
  });
}

export function signAccessToken(payload: AuthUser) {
  return signJwt({ ...payload, type: 'access' }, env.JWT_ACCESS_SECRET, env.JWT_ACCESS_TTL);
}

export function signRefreshToken(payload: AuthUser) {
  return signJwt({ ...payload, type: 'refresh' }, env.JWT_REFRESH_SECRET, env.JWT_REFRESH_TTL);
}

export function signEmailVerificationToken(payload: AuthUser) {
  return signJwt({ ...payload, type: 'email_verification' }, env.JWT_EMAIL_SECRET, '1d');
}

export function signPasswordResetToken(payload: AuthUser) {
  return signJwt({ ...payload, type: 'password_reset' }, env.JWT_RESET_SECRET, '30m');
}

export function verifyAccessToken(token: string) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload;
}

export function verifyRefreshToken(token: string) {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as JwtPayload;
}

export function verifyEmailVerificationToken(token: string) {
  return jwt.verify(token, env.JWT_EMAIL_SECRET) as JwtPayload;
}

export function verifyPasswordResetToken(token: string) {
  return jwt.verify(token, env.JWT_RESET_SECRET) as JwtPayload;
}
