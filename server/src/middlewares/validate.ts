import { Request, Response, NextFunction, RequestHandler } from 'express';
import { z } from 'zod';
import { AppError } from '../utils/AppError';
import { ERROR_CODES } from '../utils/errorCodes';

interface ValidationSchemas {
  body?: z.ZodType;
  query?: z.ZodType;
  params?: z.ZodType;
}

const PROHIBITED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_INSPECTION_DEPTH = 20;

/**
 * Chặn các key chứa toán tử MongoDB ($gt, $ne, $where, ...), dot-notation
 * hoặc prototype pollution key trước khi dữ liệu đi vào tầng service/database (Handbook §16).
 */
function hasProhibitedMongoOperator(value: unknown, depth = 0): boolean {
  if (depth > MAX_INSPECTION_DEPTH) {
    return true;
  }
  if (Array.isArray(value)) {
    return value.some((item) => hasProhibitedMongoOperator(item, depth + 1));
  }
  if (value !== null && typeof value === 'object') {
    for (const key of Object.keys(value as Record<string, unknown>)) {
      if (key.startsWith('$') || key.includes('.') || PROHIBITED_KEYS.has(key)) {
        return true;
      }
      if (
        hasProhibitedMongoOperator(
          (value as Record<string, unknown>)[key],
          depth + 1
        )
      ) {
        return true;
      }
    }
  }
  return false;
}

export function validate(schemas: ValidationSchemas): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (
        hasProhibitedMongoOperator(req.body) ||
        hasProhibitedMongoOperator(req.query) ||
        hasProhibitedMongoOperator(req.params)
      ) {
        return next(
          new AppError(
            400,
            ERROR_CODES.VALIDATION_ERROR,
            'Prohibited query operator or nesting depth detected in request'
          )
        );
      }

      req.validated = req.validated ?? {};

      if (schemas.params) {
        req.validated.params = schemas.params.parse(req.params);
      }
      if (schemas.query) {
        req.validated.query = schemas.query.parse(req.query);
      }
      if (schemas.body) {
        req.validated.body = schemas.body.parse(req.body);
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}
