/**
 * Business timezone quy ước theo Project Handbook V1.1.1 §36.1:
 * - Timestamp lưu UTC trong MongoDB.
 * - Ngày/kỳ nghiệp vụ và hiển thị theo Asia/Ho_Chi_Minh (UTC+7).
 */
export const APP_TIMEZONE = 'Asia/Ho_Chi_Minh';
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

const DATE_ONLY_REGEX = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const ISO_DATETIME_TZ_REGEX =
  /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,3})?)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d)$/;
const PERIOD_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * Parse chuỗi ngày nghiệp vụ (YYYY-MM-DD hoặc ISO-8601 có timezone) sang Date UTC.
 * - Chặn ngày không tồn tại trên lịch (vd: 2026-02-31 không bị rollover sang tháng 3).
 * - Nếu là YYYY-MM-DD, diễn giải là 00:00:00 theo giờ Việt Nam (UTC+7).
 */
export function parseBusinessDate(input: string): Date {
  const trimmed = input.trim();
  const dateOnlyMatch = DATE_ONLY_REGEX.exec(trimmed);

  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);

    // Kiểm tra ngày có thực sự tồn tại trên lịch dương (tránh 2026-02-31 -> 2026-03-03)
    const checkUtc = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
    if (
      checkUtc.getUTCFullYear() !== year ||
      checkUtc.getUTCMonth() !== month - 1 ||
      checkUtc.getUTCDate() !== day
    ) {
      throw new Error(`Invalid calendar date: ${input}`);
    }

    return new Date(checkUtc.getTime() - VN_OFFSET_MS);
  }

  if (ISO_DATETIME_TZ_REGEX.test(trimmed)) {
    const datePart = trimmed.slice(0, 10);
    // Tái kiểm tra phần lịch ngày
    parseBusinessDate(datePart);
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) {
      throw new Error(`Invalid ISO datetime value: ${input}`);
    }
    return parsed;
  }

  throw new Error(`Invalid date format: ${input}`);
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
