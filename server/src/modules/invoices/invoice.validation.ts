import { z } from 'zod';
import { parseBusinessDate } from '../../utils/date';
import { isValidObjectId } from '../../utils/objectId';

// Chỉ nhận phòng, kỳ và hạn thanh toán. Chủ nhà và số tiền do máy chủ xác định.
export const luocDoTaoHoaDon = z.strictObject({
  roomId: z.string('Mã phòng phải là chuỗi').refine(isValidObjectId, 'Mã phòng không hợp lệ'),
  period: z.string('Kỳ hóa đơn phải là chuỗi')
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Kỳ hóa đơn phải có định dạng YYYY-MM')
    .refine((ky) => Number(ky.slice(0, 4)) >= 100, 'Năm của kỳ hóa đơn không hợp lệ'),
  dueDate: z.string('Hạn thanh toán phải là chuỗi').transform((ngay, nguCanh) => {
    try {
      return parseBusinessDate(ngay);
    } catch {
      nguCanh.addIssue({ code: 'custom', message: 'Hạn thanh toán không phải là ngày hợp lệ' });
      return z.NEVER;
    }
  }),
}, {
  error: (loi) => loi.code === 'unrecognized_keys'
    ? 'Dữ liệu phát hành hóa đơn có trường không được phép'
    : 'Dữ liệu phát hành hóa đơn phải là một đối tượng',
});
