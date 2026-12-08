export type UserRole = 'OWNER' | 'TENANT';

export interface AuthTokenPayload {
  sub: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

export interface AuthenticatedUser {
  sub: string;
  role: UserRole;
  mustChangePassword: boolean;
}

export interface ValidatedRequestData {
  body?: unknown;
  query?: unknown;
  params?: unknown;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      validated?: ValidatedRequestData;
    }
  }
}

export {};
