/**
 * Business timezone quy ước theo Project Handbook V1.1.1 §36.1:
 * - Timestamp lưu UTC trong MongoDB.
 * - Ngày/kỳ nghiệp vụ và hiển thị theo Asia/Ho_Chi_Minh (UTC+7).
 */
export const APP_TIMEZONE = 'Asia/Ho_Chi_Minh';
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const PERIOD_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * Parse chuỗi ngày nghiệp vụ (YYYY-MM-DD hoặc ISO timestamp) sang Date UTC.
 * Nếu là YYYY-MM-DD, diễn giải là 00:00:00 theo giờ Việt Nam (UTC+7).
 */
export function parseBusinessDate(input: string): Date {
  if (DATE_ONLY_REGEX.test(input)) {
    const [year, month, day] = input.split('-').map(Number);
    const utcMs = Date.UTC(year, month - 1, day, 0, 0, 0, 0) - VN_OFFSET_MS;
    const date = new Date(utcMs);
    if (Number.isNaN(date.getTime())) {
      throw new Error(`Invalid date value: ${input}`);
    }
    return date;
  }

  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid date value: ${input}`);
  }
  return parsed;
}

export function isValidPeriod(period: string): boolean {
  return PERIOD_REGEX.test(period);
}

export function formatPeriodInVietnamTime(date: Date): string {
  const vnDate = new Date(date.getTime() + VN_OFFSET_MS);
  const year = vnDate.getUTCFullYear();
  const month = String(vnDate.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}
