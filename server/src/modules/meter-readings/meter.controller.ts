import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import { sendSuccess } from '../../utils/apiResponse';
import { ERROR_CODES, type ErrorCode } from '../../utils/errorCodes';
import { ghiChiSoMotPhong } from './meter.service';
import { luocDoDongChiSoCongTo, luocDoTaoNhieuChiSoCongTo } from './meter.validation';

type KetQuaGhiChiSo =
  | { roomId: string; success: true; readingId: string }
  | { roomId: string | null; success: false; error: { code: ErrorCode; message: string } };

// Ghi chỉ số theo kỳ chung và trả kết quả riêng cho từng dòng.
export async function ghiChiSoHangLoat(yeuCau: Request, phanHoi: Response) {
  const maChuNha = yeuCau.user?.sub;
  if (!maChuNha) {
    throw new AppError(401, ERROR_CODES.AUTH_UNAUTHORIZED, 'Cần đăng nhập để ghi chỉ số');
  }

  // Chỉ từ chối cả lô khi kỳ chung hoặc cấu trúc yêu cầu không hợp lệ.
  const khungDuLieu = luocDoTaoNhieuChiSoCongTo.safeParse(yeuCau.body);
  if (!khungDuLieu.success) {
    const chiTiet = khungDuLieu.error.issues.map((loi) => ({
      field: loi.path.join('.'),
      message: loi.message,
    }));
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Dữ liệu ghi chỉ số hàng loạt không hợp lệ', chiTiet);
  }

  const { period: kyGhi, readings: cacDong } = khungDuLieu.data;
  const ketQua: KetQuaGhiChiSo[] = [];
  let soDongThanhCong = 0;

  // Kiểm tra và lưu theo thứ tự đầu vào để mỗi dòng có kết quả ở đúng vị trí.
  for (const dong of cacDong) {
    const duLieuDong = luocDoDongChiSoCongTo.safeParse(dong);
    if (!duLieuDong.success) {
      const giaTriMaPhong = dong !== null && typeof dong === 'object' && 'roomId' in dong
        ? dong.roomId
        : undefined;
      const maPhong = luocDoDongChiSoCongTo.shape.roomId.safeParse(giaTriMaPhong);
      ketQua.push({
        roomId: maPhong.success ? maPhong.data : null,
        success: false,
        error: {
          code: ERROR_CODES.METER_READING_INVALID,
          message: duLieuDong.error.issues[0]?.message ?? 'Dòng ghi chỉ số không hợp lệ',
        },
      });
      continue;
    }

    const { roomId: maPhong } = duLieuDong.data;
    try {
      const banGhi = await ghiChiSoMotPhong(maChuNha, { ...duLieuDong.data, period: kyGhi });
      ketQua.push({ roomId: maPhong, success: true, readingId: String(banGhi._id) });
      soDongThanhCong += 1;
    } catch (loi) {
      // Trả lỗi nghiệp vụ của dòng và giữ chi tiết lỗi hệ thống ở phía máy chủ.
      const thongTinLoi = loi instanceof AppError && loi.status < 500
        ? { code: loi.code, message: loi.message }
        : { code: ERROR_CODES.INTERNAL_ERROR, message: 'Không thể lưu chỉ số cho phòng này' };
      ketQua.push({ roomId: maPhong, success: false, error: thongTinLoi });
    }
  }

  return sendSuccess(phanHoi, {
    data: ketQua,
    meta: { total: cacDong.length, succeeded: soDongThanhCong, failed: cacDong.length - soDongThanhCong },
  });
}
