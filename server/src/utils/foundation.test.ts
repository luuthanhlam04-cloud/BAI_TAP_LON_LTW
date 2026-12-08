import { describe, it, expect, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import { buildPaginationMeta } from './apiResponse';
import { formatPeriodInVietnamTime, isValidPeriod, parseBusinessDate } from './date';
import { ERROR_CODES } from './errorCodes';
import { errorHandler } from '../middlewares/errorHandler';
import { UserModel } from '../modules/users/user.model';

describe('Foundation Utilities, Models & Error Middleware (Handbook §11, §14, §36.1)', () => {
  it('interprets YYYY-MM-DD business dates in Asia/Ho_Chi_Minh (UTC+7)', () => {
    const parsed = parseBusinessDate('2026-12-01');
    // 2026-12-01 00:00:00+07:00 === 2026-11-30T17:00:00.000Z
    expect(parsed.toISOString()).toBe('2026-11-30T17:00:00.000Z');
    expect(formatPeriodInVietnamTime(parsed)).toBe('2026-12');
  });

  it('rejects impossible calendar dates (e.g. 2026-02-31) and garbage date strings', () => {
    expect(() => parseBusinessDate('2026-02-31')).toThrow();
    expect(() => parseBusinessDate('2026-04-31')).toThrow();
    expect(() => parseBusinessDate('2026-13-01')).toThrow();
    expect(() => parseBusinessDate('foo 1')).toThrow();
    expect(() => parseBusinessDate('123')).toThrow();

    // Valid leap day and ISO-8601 with explicit timezone pass
    expect(parseBusinessDate('2024-02-29')).toBeInstanceOf(Date);
    expect(parseBusinessDate('2026-12-01T00:00:00+07:00').toISOString()).toBe(
      '2026-11-30T17:00:00.000Z'
    );
  });

  it('validates YYYY-MM periods properly', () => {
    expect(isValidPeriod('2026-01')).toBe(true);
    expect(isValidPeriod('2026-12')).toBe(true);
    expect(isValidPeriod('2026-13')).toBe(false);
    expect(isValidPeriod('2026-00')).toBe(false);
    expect(isValidPeriod('BASELINE')).toBe(false);
  });

  it('builds pagination meta and clamps limit to max 100', () => {
    expect(buildPaginationMeta(1, 10, 47)).toEqual({
      page: 1,
      limit: 10,
      total: 47,
      totalPages: 5,
    });
    expect(buildPaginationMeta(1, 500, 120)).toEqual({
      page: 1,
      limit: 100,
      total: 120,
      totalPages: 2,
    });
    expect(buildPaginationMeta(1, 10, 0)).toEqual({
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 0,
    });
  });

  it('strips passwordHash from UserModel toJSON and toObject transforms', () => {
    const userDoc = new UserModel({
      fullName: 'Test User',
      email: 'test@example.com',
      phone: '0901234567',
      passwordHash: '$2b$10$secretHashValue',
      role: 'TENANT',
    });

    const asJson = userDoc.toJSON() as Record<string, unknown>;
    const asObj = userDoc.toObject() as Record<string, unknown>;
    expect(asJson.passwordHash).toBeUndefined();
    expect(asObj.passwordHash).toBeUndefined();
  });

  it('maps MongoDB duplicate key errors to stable Handbook error codes without leaking stack traces', () => {
    const jsonSpy = vi.fn();
    const statusSpy = vi.fn(() => ({ json: jsonSpy }));
    const res = { status: statusSpy } as unknown as Response;

    const dupContractErr = Object.assign(new Error('E11000'), {
      code: 11000,
      keyPattern: { roomId: 1 },
    });

    errorHandler(dupContractErr, {} as Request, res, vi.fn() as NextFunction);

    expect(statusSpy).toHaveBeenCalledWith(409);
    expect(jsonSpy).toHaveBeenCalledWith({
      success: false,
      error: {
        code: ERROR_CODES.CONTRACT_ALREADY_ACTIVE,
        message: 'Room already has an active contract',
      },
    });
  });

  it('sanitizes Mongoose ValidationError and maps malformed JSON to 400 VALIDATION_ERROR', () => {
    const jsonSpy = vi.fn();
    const statusSpy = vi.fn(() => ({ json: jsonSpy }));
    const res = { status: statusSpy } as unknown as Response;

    const mongooseValErr = new Error('User validation failed: secretPath is required');
    mongooseValErr.name = 'ValidationError';
    errorHandler(mongooseValErr, {} as Request, res, vi.fn() as NextFunction);
    expect(statusSpy).toHaveBeenCalledWith(400);
    expect(jsonSpy).toHaveBeenCalledWith({
      success: false,
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Database validation failed',
      },
    });

    const parseErr = Object.assign(new SyntaxError('Unexpected token'), {
      type: 'entity.parse.failed',
    });
    errorHandler(parseErr, {} as Request, res, vi.fn() as NextFunction);
    expect(jsonSpy).toHaveBeenLastCalledWith({
      success: false,
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Malformed JSON request body',
      },
    });
  });

  it('hides internal error stack/message on unexpected 500 errors', () => {
    const jsonSpy = vi.fn();
    const statusSpy = vi.fn(() => ({ json: jsonSpy }));
    const res = { status: statusSpy } as unknown as Response;

    errorHandler(
      new Error('SENSITIVE_DB_CONNECTION_STRING'),
      {} as Request,
      res,
      vi.fn() as NextFunction
    );

    expect(statusSpy).toHaveBeenCalledWith(500);
    expect(jsonSpy).toHaveBeenCalledWith({
      success: false,
      error: {
        code: ERROR_CODES.INTERNAL_ERROR,
        message: 'Internal server error',
      },
    });
  });
});
