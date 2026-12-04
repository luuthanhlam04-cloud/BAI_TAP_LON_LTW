import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError, ErrorDetail } from '../utils/AppError';
import { ERROR_CODES } from '../utils/errorCodes';
import { env } from '../config/env';

interface MongoDuplicateError extends Error {
  code?: number;
  keyPattern?: Record<string, unknown>;
  keyValue?: Record<string, unknown>;
}

interface MulterLikeError extends Error {
  code?: string;
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // 1. Custom AppError
  if (err instanceof AppError) {
    res.status(err.status).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
    return;
  }

  // 2. Zod validation error
  if (err instanceof ZodError) {
    const details: ErrorDetail[] = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    res.status(400).json({
      success: false,
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Validation failed',
        details,
      },
    });
    return;
  }

  // 3. MongoDB duplicate key (E11000)
  const mongoErr = err as MongoDuplicateError;
  if (mongoErr && mongoErr.code === 11000) {
    const keys = mongoErr.keyPattern ? Object.keys(mongoErr.keyPattern) : [];
    let code: string = ERROR_CODES.VALIDATION_ERROR;
    let message = 'Duplicate resource conflict';

    if (keys.includes('email')) {
      code = ERROR_CODES.USER_ALREADY_EXISTS;
      message = 'Email already exists';
    } else if (keys.includes('roomId') && keys.length === 1) {
      code = ERROR_CODES.CONTRACT_ALREADY_ACTIVE;
      message = 'Room already has an active contract';
    } else if (keys.includes('contractId') && keys.includes('period')) {
      code = ERROR_CODES.METER_READING_DUPLICATE;
      message = 'Meter reading already exists for this contract and period';
    } else if (keys.includes('roomId') && keys.includes('period')) {
      code = ERROR_CODES.INVOICE_DUPLICATE;
      message = 'Invoice already exists for this room and period';
    } else if (keys.includes('invoiceId')) {
      code = ERROR_CODES.PAYMENT_ALREADY_EXISTS;
      message = 'Payment already exists for this invoice';
    } else if (keys.includes('propertyId') && keys.includes('name')) {
      code = ERROR_CODES.ROOM_DUPLICATE_NAME;
      message = 'Room name already exists in this property';
    }

    res.status(409).json({
      success: false,
      error: { code, message },
    });
    return;
  }

  // 4. Mongoose CastError / ValidationError
  if (err instanceof Error && err.name === 'CastError') {
    res.status(400).json({
      success: false,
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Invalid identifier format',
      },
    });
    return;
  }

  if (err instanceof Error && err.name === 'ValidationError') {
    res.status(400).json({
      success: false,
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: err.message || 'Database validation failed',
      },
    });
    return;
  }

  // 5. Multer errors
  const multerErr = err as MulterLikeError;
  if (multerErr && multerErr.name === 'MulterError') {
    const isTooLarge = multerErr.code === 'LIMIT_FILE_SIZE';
    res.status(400).json({
      success: false,
      error: {
        code: isTooLarge
          ? ERROR_CODES.UPLOAD_FILE_TOO_LARGE
          : ERROR_CODES.UPLOAD_INVALID_TYPE,
        message: multerErr.message,
      },
    });
    return;
  }

  // 6. Unexpected error — never leak stack trace or internal DB details
  if (env.NODE_ENV !== 'test') {
    console.error('[UnhandledError]', err);
  }

  res.status(500).json({
    success: false,
    error: {
      code: ERROR_CODES.INTERNAL_ERROR,
      message: 'Internal server error',
    },
  });
}
