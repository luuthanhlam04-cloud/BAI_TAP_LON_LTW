import type { Request, Response } from 'express';
import { z } from 'zod';
import { DEFAULT_LIMIT, DEFAULT_PAGE, MAX_LIMIT, sendSuccess } from '../../utils/apiResponse';
import { isValidObjectId } from '../../utils/objectId';
import { layChiTietHoaDon, lietKeHoaDon, taoHoaDonHangLoat, taoHoaDonMotPhong } from './invoice.service';
import { luocDoTaoHoaDon } from './invoice.validation';

// Chỉ kiểm tra khung chung tại đây để mã phòng sai được trả lỗi riêng theo dòng.
const luocDoTaoHoaDonHangLoat = luocDoTaoHoaDon.omit({ roomId: true }).extend({
  roomIds: z.array(z.unknown(), 'Danh sách mã phòng phải là một mảng'),
});

const soPhanTrang = z.string('Tham số phân trang phải là một giá trị')
  .regex(/^\d+$/, 'Tham số phân trang phải là số nguyên dương')
  .transform(Number);

const luocDoBoLocHoaDon = z.strictObject({
  period: luocDoTaoHoaDon.shape.period.optional(),
  status: z.enum(['UNPAID', 'PAID'], 'Trạng thái lọc phải là UNPAID hoặc PAID').optional(),
  page: soPhanTrang.pipe(z.number().int('Số trang vượt phạm vi hợp lệ')
    .positive('Số trang phải lớn hơn 0')).default(DEFAULT_PAGE),
  limit: soPhanTrang.pipe(z.number().int('Số hóa đơn mỗi trang phải là số nguyên')
    .min(1, 'Số hóa đơn mỗi trang phải lớn hơn 0')
    .max(MAX_LIMIT, `Số hóa đơn mỗi trang không được vượt quá ${MAX_LIMIT}`)).default(DEFAULT_LIMIT),
}, { error: 'Bộ lọc hóa đơn chứa tham số không hợp lệ' });

const luocDoMaHoaDon = z.strictObject({
  id: z.string('Mã hóa đơn phải là chuỗi').refine(isValidObjectId, 'Mã hóa đơn không hợp lệ'),
});

// Trả hóa đơn mới sau khi service kiểm tra quyền và lưu snapshot.
export async function phatHanhHoaDon(yeuCau: Request, phanHoi: Response) {
  const hoaDon = await taoHoaDonMotPhong(yeuCau.user, yeuCau.body);
  return sendSuccess(phanHoi, { status: 201, data: hoaDon });
}

// Dùng mã 200 cho lô đã xử lý và để từng kết quả thể hiện thành công hay thất bại.
export async function phatHanhHoaDonHangLoat(yeuCau: Request, phanHoi: Response) {
  const duLieu = luocDoTaoHoaDonHangLoat.parse(yeuCau.body);
  const ketQua = await taoHoaDonHangLoat(yeuCau.user, duLieu);
  return sendSuccess(phanHoi, ketQua);
}

// Chỉ chuyển bộ lọc hợp lệ vào service. Phạm vi quyền luôn lấy từ JWT.
export async function danhSachHoaDon(yeuCau: Request, phanHoi: Response) {
  const boLoc = luocDoBoLocHoaDon.parse(yeuCau.query);
  const ketQua = await lietKeHoaDon(yeuCau.user, boLoc);
  return sendSuccess(phanHoi, ketQua);
}

// Dùng chung cách trả chi tiết cho chủ nhà và người thuê sau khi kiểm tra quyền.
export async function chiTietHoaDon(yeuCau: Request, phanHoi: Response) {
  const { id: maHoaDon } = luocDoMaHoaDon.parse(yeuCau.params);
  const hoaDon = await layChiTietHoaDon(yeuCau.user, maHoaDon);
  return sendSuccess(phanHoi, { data: hoaDon });
}
