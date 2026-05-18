import type { Request, Response } from 'express';
import { Router } from 'express';

import { prisma } from '@/database/prisma';
import { asyncHandler } from '@/common/utils/async-handler';
import { comparePassword, hashPassword } from '@/common/utils/password';
import { authenticate } from '@/shared/middleware/auth';
import { validateRequest } from '@/shared/middleware/validate';
import { z } from 'zod';
import { ConflictError, NotFoundError, UnauthorizedError } from '@/common/errors/app-error';
import { sendSuccess } from '@/common/http/response';
import {
  signAccessToken,
  signEmailVerificationToken,
  signPasswordResetToken,
  signRefreshToken,
  verifyEmailVerificationToken,
  verifyPasswordResetToken,
  verifyRefreshToken,
} from '@/common/auth/jwt';
import { hashToken } from '@/common/utils/crypto';
import { logger } from '@/shared/logging/logger';

const registerSchema = z.object({
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(8).max(32).optional(),
  password: z.string().min(8).max(64),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(64),
});

const tokenSchema = z.object({
  refreshToken: z.string().min(10),
});

const emailSchema = z.object({
  email: z.string().email(),
});

const resetPasswordSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8).max(64),
});

const verifyEmailSchema = z.object({
  token: z.string().min(10),
});

class AuthRepository {
  findUserByEmail(email: string) {
    return prisma.user.findFirst({
      where: { email, deletedAt: null },
    });
  }

  findUserById(id: string) {
    return prisma.user.findFirst({
      where: { id, deletedAt: null },
    });
  }

  createUser(data: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    passwordHash: string;
  }) {
    return prisma.user.create({
      data: {
        ...data,
        cart: { create: {} },
      },
    });
  }

  createRefreshToken(data: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    userAgent?: string;
    ipAddress?: string;
  }) {
    return prisma.refreshToken.create({ data });
  }

  findRefreshToken(tokenHashValue: string) {
    return prisma.refreshToken.findFirst({
      where: {
        tokenHash: tokenHashValue,
        revokedAt: null,
      },
      include: {
        user: true,
      },
    });
  }

  revokeRefreshToken(tokenHashValue: string) {
    return prisma.refreshToken.updateMany({
      where: {
        tokenHash: tokenHashValue,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }

  revokeAllUserTokens(userId: string) {
    return prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  updateUser(
    userId: string,
    data: Parameters<typeof prisma.user.update>[0]['data'],
  ) {
    return prisma.user.update({
      where: { id: userId },
      data,
    });
  }
}

class AuthService {
  constructor(private readonly repository: AuthRepository) {}

  private async issueTokensForUser(
    userId: string,
    email: string,
    tokenVersion: number,
    context: { userAgent?: string; ipAddress?: string },
  ) {
    const accessToken = signAccessToken({ userId, email, tokenVersion });
    const refreshToken = signRefreshToken({ userId, email, tokenVersion });
    const payloadToken = verifyRefreshToken(refreshToken);

    await this.repository.createRefreshToken({
      userId,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(payloadToken.exp! * 1000),
      userAgent: context.userAgent,
      ipAddress: context.ipAddress,
    });

    return {
      accessToken,
      refreshToken,
    };
  }

  async register(payload: z.infer<typeof registerSchema>) {
    const existingUser = await this.repository.findUserByEmail(payload.email);
    if (existingUser) {
      throw new ConflictError('User already exists with this email');
    }

    const passwordHash = await hashPassword(payload.password);
    const user = await this.repository.createUser({
      firstName: payload.firstName,
      lastName: payload.lastName,
      email: payload.email,
      phone: payload.phone,
      passwordHash,
    });

    const verificationToken = signEmailVerificationToken({
      userId: user.id,
      email: user.email,
      tokenVersion: user.tokenVersion,
    });

    logger.info({ email: user.email, verificationToken }, 'Verification email queued');

    return {
      user,
      verificationToken,
    };
  }

  async login(payload: z.infer<typeof loginSchema>, context: { userAgent?: string; ipAddress?: string }) {
    const user = await this.repository.findUserByEmail(payload.email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isPasswordValid = await comparePassword(payload.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    await this.repository.updateUser(user.id, { lastLoginAt: new Date() });

    return {
      user,
      ...(await this.issueTokensForUser(user.id, user.email, user.tokenVersion, context)),
    };
  }

  async logout(refreshToken: string) {
    await this.repository.revokeRefreshToken(hashToken(refreshToken));
  }

  async refresh(refreshToken: string, context: { userAgent?: string; ipAddress?: string }) {
    const decoded = verifyRefreshToken(refreshToken);
    const storedToken = await this.repository.findRefreshToken(hashToken(refreshToken));

    if (!storedToken || storedToken.user.deletedAt || storedToken.user.tokenVersion !== decoded.tokenVersion) {
      throw new UnauthorizedError('Refresh token is invalid');
    }

    await this.repository.revokeRefreshToken(hashToken(refreshToken));
    return {
      user: storedToken.user,
      ...(await this.issueTokensForUser(
        storedToken.user.id,
        storedToken.user.email,
        storedToken.user.tokenVersion,
        context,
      )),
    };
  }

  async forgotPassword(email: string) {
    const user = await this.repository.findUserByEmail(email);
    if (!user) {
      return;
    }

    const resetToken = signPasswordResetToken({
      userId: user.id,
      email: user.email,
      tokenVersion: user.tokenVersion,
    });

    logger.info({ email: user.email, resetToken }, 'Password reset email queued');
  }

  async resetPassword(payload: z.infer<typeof resetPasswordSchema>) {
    const decoded = verifyPasswordResetToken(payload.token);
    const user = await this.repository.findUserById(decoded.userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    await this.repository.updateUser(user.id, {
      passwordHash: await hashPassword(payload.password),
      tokenVersion: { increment: 1 },
    });
    await this.repository.revokeAllUserTokens(user.id);
  }

  async verifyEmail(token: string) {
    const decoded = verifyEmailVerificationToken(token);
    const user = await this.repository.findUserById(decoded.userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    return this.repository.updateUser(user.id, {
      isEmailVerified: true,
      status: 'ACTIVE',
    });
  }

  async me(userId: string) {
    const user = await this.repository.findUserById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    return user;
  }
}

class AuthController {
  constructor(private readonly service: AuthService) {}

  register = asyncHandler(async (req: Request, res: Response) => {
    const result = await this.service.register(req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'User registered successfully',
      data: result,
    });
  });

  login = asyncHandler(async (req: Request, res: Response) => {
    const result = await this.service.login(req.body, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    return sendSuccess(res, {
      message: 'Login successful',
      data: result,
    });
  });

  logout = asyncHandler(async (req: Request, res: Response) => {
    await this.service.logout(req.body.refreshToken);
    return sendSuccess(res, {
      message: 'Logout successful',
      data: null,
    });
  });

  refreshToken = asyncHandler(async (req: Request, res: Response) => {
    const result = await this.service.refresh(req.body.refreshToken, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    return sendSuccess(res, {
      message: 'Token refreshed successfully',
      data: result,
    });
  });

  forgotPassword = asyncHandler(async (req: Request, res: Response) => {
    await this.service.forgotPassword(req.body.email);
    return sendSuccess(res, {
      message: 'If the email exists, a reset link has been sent',
      data: null,
    });
  });

  resetPassword = asyncHandler(async (req: Request, res: Response) => {
    await this.service.resetPassword(req.body);
    return sendSuccess(res, {
      message: 'Password reset successfully',
      data: null,
    });
  });

  verifyEmail = asyncHandler(async (req: Request, res: Response) => {
    const user = await this.service.verifyEmail(req.body.token);
    return sendSuccess(res, {
      message: 'Email verified successfully',
      data: user,
    });
  });

  me = asyncHandler(async (req: Request, res: Response) => {
    const user = await this.service.me(req.user!.userId);
    return sendSuccess(res, {
      message: 'Current user fetched successfully',
      data: user,
    });
  });
}

const authRepository = new AuthRepository();
const authService = new AuthService(authRepository);
const authController = new AuthController(authService);

export const authRouter = Router();

authRouter.post('/register', validateRequest({ body: registerSchema }), authController.register);
authRouter.post('/login', validateRequest({ body: loginSchema }), authController.login);
authRouter.post('/logout', validateRequest({ body: tokenSchema }), authController.logout);
authRouter.post('/refresh-token', validateRequest({ body: tokenSchema }), authController.refreshToken);
authRouter.post('/forgot-password', validateRequest({ body: emailSchema }), authController.forgotPassword);
authRouter.post('/reset-password', validateRequest({ body: resetPasswordSchema }), authController.resetPassword);
authRouter.post('/verify-email', validateRequest({ body: verifyEmailSchema }), authController.verifyEmail);
authRouter.get('/me', authenticate, authController.me);
