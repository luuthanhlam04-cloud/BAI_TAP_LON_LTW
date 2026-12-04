import { Response } from 'express';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessOptions<T, M = Record<string, unknown>> {
  status?: number;
  message?: string;
  data: T;
  meta?: M;
}

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 100;

export function buildPaginationMeta(
  page: number,
  limit: number,
  total: number
): PaginationMeta {
  const safeLimit = Math.min(Math.max(1, Math.floor(limit)), MAX_LIMIT);
  const safePage = Math.max(1, Math.floor(page));
  const totalPages = total === 0 ? 0 : Math.ceil(total / safeLimit);
  return {
    page: safePage,
    limit: safeLimit,
    total,
    totalPages,
  };
}

export function sendSuccess<T, M = Record<string, unknown>>(
  res: Response,
  options: ApiSuccessOptions<T, M>
): Response {
  const { status = 200, message, data, meta } = options;
  const payload: {
    success: true;
    message?: string;
    data: T;
    meta?: M;
  } = {
    success: true,
    data,
  };

  if (message) {
    payload.message = message;
  }

  if (meta !== undefined) {
    payload.meta = meta;
  }

  return res.status(status).json(payload);
}
