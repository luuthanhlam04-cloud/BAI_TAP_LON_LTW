import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import { mongo } from 'mongoose';
import type { z } from 'zod';
import { AppError } from '../../utils/AppError';
import { sendSuccess } from '../../utils/apiResponse';
import { ERROR_CODES, type ErrorCode } from '../../utils/errorCodes';
import {
  ghiChiSoMotPhong,
  kiemTraKyGhiKhongTuongLai,
  layChiTietChiSo,
  layLichSuChiSoPhong,
  lietKeChiSo,
} from './meter.service';
import {
  luocDoDongChiSoCongTo,
  type BoLocDanhSachChiSo,
  type BoLocLichSuChiSo,
  type luocDoMaChiSo,
  type luocDoMaPhongChiSo,
  type luocDoTaoChiSoCongTo,
  type luocDoTaoNhieuChiSoCongTo,
} from './meter.validation';

type KetQuaGhiChiSo =
  | { roomId: string; success: true; readingId: string }
  | { roomId: string | null; success: false; error: { code: ErrorCode; message: string } };

function layMaChuNha(yeuCau: Request) {
  if (!yeuCau.user?.sub) {
    throw new AppError(401, ERROR_CODES.AUTH_UNAUTHORIZED, 'Cần đăng nhập để truy cập chỉ số');
  }
  return yeuCau.user.sub;
}

export async function danhSachChiSo(yeuCau: Request, phanHoi: Response) {
  const maChuNha = layMaChuNha(yeuCau);
  const boLoc = yeuCau.validated?.query as BoLocDanhSachChiSo;
  return sendSuccess(phanHoi, await lietKeChiSo(maChuNha, boLoc));
}

export async function chiTietChiSo(yeuCau: Request, phanHoi: Response) {
  const maChuNha = layMaChuNha(yeuCau);
  const { id } = yeuCau.validated?.params as z.output<typeof luocDoMaChiSo>;
  return sendSuccess(phanHoi, { data: await layChiTietChiSo(maChuNha, id) });
}

export async function lichSuChiSoPhong(yeuCau: Request, phanHoi: Response) {
  const maChuNha = layMaChuNha(yeuCau);
  const { roomId } = yeuCau.validated?.params as z.output<typeof luocDoMaPhongChiSo>;
  const boLoc = yeuCau.validated?.query as BoLocLichSuChiSo;
  return sendSuccess(phanHoi, await layLichSuChiSoPhong(maChuNha, roomId, boLoc));
}

export async function taoChiSoMotPhong(yeuCau: Request, phanHoi: Response) {
  const maChuNha = layMaChuNha(yeuCau);
  const duLieu = yeuCau.validated?.body as z.output<typeof luocDoTaoChiSoCongTo>;
  const {
    _id, roomId, contractId, readingType, period,
    electricityPrevious, electricityCurrent, waterPrevious, waterCurrent, recordedAt,
  } = await ghiChiSoMotPhong(maChuNha, duLieu);

  return sendSuccess(phanHoi, {
    status: 201,
    data: {
      _id, roomId, contractId, readingType, period,
      electricityPrevious, electricityCurrent, waterPrevious, waterCurrent, recordedAt,
    },
  });
}

// Ghi chỉ số theo kỳ chung và trả kết quả riêng cho từng dòng.
export async function ghiChiSoHangLoat(yeuCau: Request, phanHoi: Response) {
  const maChuNha = yeuCau.user?.sub;
  if (!maChuNha) {
    throw new AppError(401, ERROR_CODES.AUTH_UNAUTHORIZED, 'Cần đăng nhập để ghi chỉ số');
  }

  const { period: kyGhi, readings: cacDong } =
    yeuCau.validated?.body as z.output<typeof luocDoTaoNhieuChiSoCongTo>;
  const thoiDiemGhi = new Date();
  kiemTraKyGhiKhongTuongLai(kyGhi, thoiDiemGhi);

  const requestId = randomUUID();
  const ketQua: KetQuaGhiChiSo[] = [];
  let soDongThanhCong = 0;

  // Kiểm tra và lưu theo thứ tự đầu vào để mỗi dòng có kết quả ở đúng vị trí.
  for (const [viTri, dong] of cacDong.entries()) {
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
      const banGhi = await ghiChiSoMotPhong(maChuNha, { ...duLieuDong.data, period: kyGhi }, thoiDiemGhi);
      ketQua.push({ roomId: maPhong, success: true, readingId: String(banGhi._id) });
      soDongThanhCong += 1;
    } catch (loi) {
      const loiNghiepVu = loi instanceof AppError && loi.status < 500;
      if (!loiNghiepVu) {
        const loaiLoiMongo = loi instanceof mongo.MongoServerError;
        console.error('[BillingBulkRowError]', {
          requestId,
          operation: 'meter-readings.bulk',
          period: kyGhi,
          row: viTri + 1,
          errorType: loaiLoiMongo ? 'MongoServerError' : loi instanceof AppError ? 'AppError' : 'UnexpectedError',
          ...(loaiLoiMongo && typeof loi.code === 'number' && Number.isSafeInteger(loi.code)
            ? { technicalCode: loi.code }
            : {}),
        });
      }
      const thongTinLoi = loiNghiepVu
        ? { code: loi.code, message: loi.message }
        : { code: ERROR_CODES.INTERNAL_ERROR, message: 'Không thể lưu chỉ số cho phòng này' };
      ketQua.push({ roomId: maPhong, success: false, error: thongTinLoi });
    }
  }

  return sendSuccess(phanHoi, {
    data: ketQua,
    meta: { total: cacDong.length, succeeded: soDongThanhCong, failed: cacDong.length - soDongThanhCong, requestId },
  });
}
