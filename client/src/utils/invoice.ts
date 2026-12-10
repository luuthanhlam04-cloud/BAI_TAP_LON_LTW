import type { InvoiceStatus } from '../types/invoice';
import type { PaymentMethod } from '../types/payment';

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Tiền mặt',
  BANK_TRANSFER: 'Chuyển khoản',
  OTHER: 'Khác',
};

export const PERIOD_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

export function isValidPeriod(period: string): boolean {
  return PERIOD_REGEX.test(period.trim());
}

/**
 * Kiểm tra hóa đơn quá hạn động theo múi giờ Asia/Ho_Chi_Minh (Handbook §8.5).
 */
export function computeIsOverdue(
  status: InvoiceStatus,
  dueDateInput?: string | Date | null,
  serverFlag?: boolean
): boolean {
  if (typeof serverFlag === 'boolean') {
    return serverFlag;
  }
  if (status !== 'UNPAID' || !dueDateInput) {
    return false;
  }
  const due = typeof dueDateInput === 'string' ? new Date(dueDateInput) : dueDateInput;
  if (Number.isNaN(due.getTime())) {
    return false;
  }

  const now = new Date();
  const dueVn = new Date(due.getTime() + VN_OFFSET_MS);
  const nowVn = new Date(now.getTime() + VN_OFFSET_MS);

  const dueDay = Date.UTC(dueVn.getUTCFullYear(), dueVn.getUTCMonth(), dueVn.getUTCDate());
  const nowDay = Date.UTC(nowVn.getUTCFullYear(), nowVn.getUTCMonth(), nowVn.getUTCDate());

  return dueDay < nowDay;
}
