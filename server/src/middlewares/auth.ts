import { Request, Response, NextFunction, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { ERROR_CODES } from '../utils/errorCodes';
import { isValidObjectId } from '../utils/objectId';
import { AuthTokenPayload, UserRole } from '../types/express';
import { UserModel } from '../modules/users/user.model';

/**
 * Xác thực JWT từ header `Authorization: Bearer <token>`.
 * Đồng thời kiểm tra định dạng ObjectId của `sub`, trạng thái tài khoản (`isActive`)
 * và cờ `mustChangePassword` theo Handbook V1.1.1 §15.1 & §8.7.
 */
export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(
        401,
        ERROR_CODES.AUTH_UNAUTHORIZED,
        'Authentication token is required'
      );
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new AppError(
        401,
        ERROR_CODES.AUTH_UNAUTHORIZED,
        'Authentication token is required'
      );
    }

    let decoded: AuthTokenPayload;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET, {
        algorithms: ['HS256'],
      }) as AuthTokenPayload;
    } catch (err) {
      if (err instanceof jwt.TokenExpiredError) {
        throw new AppError(
          401,
          ERROR_CODES.AUTH_TOKEN_EXPIRED,
          'Authentication token has expired'
        );
      }
      throw new AppError(
        401,
        ERROR_CODES.AUTH_UNAUTHORIZED,
        'Invalid authentication token'
      );
    }

    if (
      typeof decoded.sub !== 'string' ||
      !isValidObjectId(decoded.sub) ||
      (decoded.role !== 'OWNER' && decoded.role !== 'TENANT')
    ) {
      throw new AppError(
        401,
        ERROR_CODES.AUTH_UNAUTHORIZED,
        'Invalid authentication token payload'
      );
    }

    const user = await UserModel.findById(decoded.sub)
      .select('_id role isActive mustChangePassword')
      .lean();

    if (!user) {
      throw new AppError(
        401,
        ERROR_CODES.AUTH_UNAUTHORIZED,
        'User account no longer exists'
      );
    }

    if (!user.isActive) {
      throw new AppError(
        403,
        ERROR_CODES.USER_INACTIVE,
        'User account is deactivated'
      );
    }

    req.user = {
      sub: String(user._id),
      role: user.role,
      mustChangePassword: Boolean(user.mustChangePassword),
    };

    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Kiểm tra quyền theo Role (OWNER | TENANT).
 * Kết hợp kiểm tra `mustChangePassword` cho Tenant đối với mọi API nghiệp vụ
 * ngoài `GET /auth/me` và `PATCH /auth/change-password` (Handbook §15.1).
 * Lưu ý: `PATCH /auth/profile` cũng phải gắn `authorize('OWNER', 'TENANT')`.
 */
export function authorize(...allowedRoles: UserRole[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(
        new AppError(401, ERROR_CODES.AUTH_UNAUTHORIZED, 'Authentication required')
      );
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          403,
          ERROR_CODES.AUTH_FORBIDDEN,
          'You do not have permission to access this resource'
        )
      );
    }

    if (req.user.role === 'TENANT' && req.user.mustChangePassword) {
      return next(
        new AppError(
          403,
          ERROR_CODES.AUTH_FORBIDDEN,
          'Password change is required before accessing business features'
        )
      );
    }

    return next();
  };
}
