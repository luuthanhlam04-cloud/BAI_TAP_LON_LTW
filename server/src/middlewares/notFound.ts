import { Request, Response } from 'express';
import { ERROR_CODES } from '../utils/errorCodes';

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    error: {
      code: ERROR_CODES.NOT_FOUND,
      message: 'Resource not found',
    },
  });
}
