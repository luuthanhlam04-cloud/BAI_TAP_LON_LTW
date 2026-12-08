import { z } from 'zod';
import { DEFAULT_LIMIT, DEFAULT_PAGE, MAX_LIMIT } from '../../utils/apiResponse';
import { parseBusinessDate } from '../../utils/date';
import { isValidObjectId } from '../../utils/objectId';

export const luocDoMaPhongHoaDon = z.string('Mã phòng phải là chuỗi')
  .refine(isValidObjectId, 'Mã phòng không hợp lệ');

const luocDoYeuCauTaoHoaDon = z.strictObject({
  roomId: luocDoMaPhongHoaDon,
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
  totalAmount: z.unknown().optional(),
}, {
  error: (loi) => loi.code === 'unrecognized_keys'
    ? 'Dữ liệu phát hành hóa đơn có trường không được phép'
    : 'Dữ liệu phát hành hóa đơn phải là một đối tượng',
});

// Bỏ qua totalAmount do client gửi. Service tính lại từ hợp đồng và chỉ số.
export const luocDoTaoHoaDon = luocDoYeuCauTaoHoaDon.transform(({ roomId, period, dueDate }) => ({
  roomId, period, dueDate,
}));

export const luocDoTaoHoaDonHangLoat = luocDoYeuCauTaoHoaDon.omit({ roomId: true }).extend({
  roomIds: z.array(z.unknown(), 'Danh sách mã phòng phải là một mảng')
    .min(1, 'Danh sách mã phòng phải có ít nhất 1 dòng')
    .max(50, 'Danh sách mã phòng chỉ được có tối đa 50 dòng'),
}).transform(({ roomIds, period, dueDate }) => ({
  roomIds, period, dueDate,
}));

const soPhanTrang = z.string('Tham số phân trang phải là một giá trị')
  .regex(/^\d+$/, 'Tham số phân trang phải là số nguyên dương')
  .transform(Number);

export const luocDoBoLocHoaDon = z.strictObject({
  period: luocDoYeuCauTaoHoaDon.shape.period.optional(),
  status: z.enum(['UNPAID', 'PAID'], 'Trạng thái lọc phải là UNPAID hoặc PAID').optional(),
  page: soPhanTrang.pipe(z.number().int('Số trang vượt phạm vi hợp lệ')
    .positive('Số trang phải lớn hơn 0')).default(DEFAULT_PAGE),
  limit: soPhanTrang.pipe(z.number().int('Số hóa đơn mỗi trang phải là số nguyên')
    .min(1, 'Số hóa đơn mỗi trang phải lớn hơn 0')
    .max(MAX_LIMIT, `Số hóa đơn mỗi trang không được vượt quá ${MAX_LIMIT}`)).default(DEFAULT_LIMIT),
}, { error: 'Bộ lọc hóa đơn chứa tham số không hợp lệ' });

export const luocDoMaHoaDon = z.strictObject({
  id: z.string('Mã hóa đơn phải là chuỗi').refine(isValidObjectId, 'Mã hóa đơn không hợp lệ'),
});

export type DuLieuTaoHoaDon = z.output<typeof luocDoTaoHoaDon>;
export type DuLieuTaoHoaDonHangLoat = z.output<typeof luocDoTaoHoaDonHangLoat>;
export type BoLocHoaDon = z.output<typeof luocDoBoLocHoaDon>;
export type ThamSoMaHoaDon = z.output<typeof luocDoMaHoaDon>;
