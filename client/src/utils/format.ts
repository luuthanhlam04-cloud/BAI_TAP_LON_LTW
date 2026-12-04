import axios from 'axios';
import { ERROR_MESSAGES } from '../constants/errorCodes';
import type { ApiErrorResponse } from '../types/api';

const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumberVN(value: number): string {
  return new Intl.NumberFormat('vi-VN').format(value);
}

export function formatDateVN(dateInput?: string | Date | null): string {
  if (!dateInput) return '—';
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: VN_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatDateTimeVN(dateInput?: string | Date | null): string {
  if (!dateInput) return '—';
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: VN_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getApiErrorMessage(err: unknown, fallback = 'Đã xảy ra lỗi. Vui lòng thử lại.'): string {
  if (axios.isAxiosError<ApiErrorResponse>(err)) {
    const apiErr = err.response?.data?.error;
    if (apiErr) {
      if (apiErr.details && apiErr.details.length > 0) {
        return apiErr.details.map((d) => (d.field ? `${d.field}: ${d.message}` : d.message)).join('; ');
      }
      if (apiErr.code && ERROR_MESSAGES[apiErr.code]) {
        return ERROR_MESSAGES[apiErr.code];
      }
      if (apiErr.message) {
        return apiErr.message;
      }
    }
    if (err.message === 'Network Error') {
      return 'Không thể kết nối tới máy chủ API. Vui lòng kiểm tra Backend đang chạy.';
    }
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}
