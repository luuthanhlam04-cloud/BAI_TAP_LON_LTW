import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError, ErrorDetail } from '../utils/AppError';
import { ERROR_CODES } from '../utils/errorCodes';
import { env } from '../config/env';

interface MongoDuplicateError extends Error {
  code?: number;
  keyPattern?: Record<string, unknown>;
}

interface BodyParserLikeError extends Error {
  type?: string;
  status?: number;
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

  // 2. Malformed JSON / oversized payload from express.json()
  const bodyErr = err as BodyParserLikeError;
  if (bodyErr?.type === 'entity.parse.failed') {
    res.status(400).json({
      success: false,
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Malformed JSON request body',
      },
    });
    return;
  }

  if (bodyErr?.type === 'entity.too.large') {
    res.status(400).json({
      success: false,
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Request payload is too large',
      },
    });
    return;
  }

  // 3. Zod validation error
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

  // 4. MongoDB duplicate key (E11000)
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

  // 5. Mongoose CastError / ValidationError — sanitize message (never expose internal schema)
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
        message: 'Database validation failed',
      },
    });
    return;
  }

  // 6. Multer errors
  const multerErr = err as MulterLikeError;
  if (multerErr && multerErr.name === 'MulterError') {
    let code: string = ERROR_CODES.UPLOAD_INVALID_TYPE;
    if (multerErr.code === 'LIMIT_FILE_SIZE') {
      code = ERROR_CODES.UPLOAD_FILE_TOO_LARGE;
    } else if (
      multerErr.code === 'LIMIT_FILE_COUNT' ||
      multerErr.code === 'LIMIT_UNEXPECTED_FILE'
    ) {
      code = ERROR_CODES.VALIDATION_ERROR;
    }
    res.status(400).json({
      success: false,
      error: {
        code,
        message: multerErr.message,
      },
    });
    return;
  }

  // 7. Unexpected error — never leak stack trace or internal DB details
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
