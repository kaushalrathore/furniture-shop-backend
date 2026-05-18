export interface AuthUser {
  userId: string;
  email: string;
  tokenVersion: number;
}

export interface JwtPayload extends AuthUser {
  type: 'access' | 'refresh' | 'email_verification' | 'password_reset';
  iat?: number;
  exp?: number;
}
