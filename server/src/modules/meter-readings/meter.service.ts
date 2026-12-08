import mongoose, { mongo } from 'mongoose';
import type { z } from 'zod';
import { AppError } from '../../utils/AppError';
import { buildPaginationMeta } from '../../utils/apiResponse';
import { formatPeriodInVietnamTime } from '../../utils/date';
import { ERROR_CODES } from '../../utils/errorCodes';
import { ContractModel } from '../contracts/contract.model';
import { PropertyModel } from '../properties/property.model';
import { RoomModel } from '../rooms/room.model';
import { MeterReadingModel } from './meterReading.model';
import type { BoLocDanhSachChiSo, BoLocLichSuChiSo, luocDoTaoChiSoCongTo } from './meter.validation';

type DuLieuGhiChiSo = z.infer<typeof luocDoTaoChiSoCongTo>;

const truongChiSo = '_id roomId contractId readingType period electricityPrevious electricityCurrent waterPrevious waterCurrent recordedAt';

async function layMaPhongCuaChuNha(maChuNha: string, maPhong?: string) {
  const cacMaNhaTro = await PropertyModel.distinct('_id', { ownerId: maChuNha });
  return RoomModel.distinct('_id', {
    propertyId: { $in: cacMaNhaTro },
    ...(maPhong && { _id: maPhong }),
  });
}

async function truyVanDanhSachChiSo(
  cacMaPhong: mongoose.Types.ObjectId[],
  { page: trang, limit: gioiHan, period: ky }: BoLocLichSuChiSo,
) {
  const truyVan = { roomId: { $in: cacMaPhong }, ...(ky && { period: ky }) };
  const tongSo = cacMaPhong.length ? await MeterReadingModel.countDocuments(truyVan) : 0;
  const viTri = (trang - 1) * gioiHan;
  const duLieu = viTri < tongSo
    ? await MeterReadingModel.find(truyVan).select(truongChiSo)
      .sort({ recordedAt: -1, _id: -1 }).skip(viTri).limit(gioiHan).lean()
    : [];

  return { data: duLieu, meta: buildPaginationMeta(trang, gioiHan, tongSo) };
}

export async function lietKeChiSo(maChuNha: string, boLoc: BoLocDanhSachChiSo) {
  const cacMaPhong = await layMaPhongCuaChuNha(maChuNha, boLoc.roomId);
  return truyVanDanhSachChiSo(cacMaPhong, boLoc);
}

export async function layChiTietChiSo(maChuNha: string, maChiSo: string) {
  const cacMaPhong = await layMaPhongCuaChuNha(maChuNha);
  const banGhi = await MeterReadingModel.findOne({ _id: maChiSo, roomId: { $in: cacMaPhong } })
    .select(truongChiSo).lean();
  if (!banGhi) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Không tìm thấy bản ghi chỉ số');
  }
  return banGhi;
}

export async function layLichSuChiSoPhong(maChuNha: string, maPhong: string, boLoc: BoLocLichSuChiSo) {
  const phong = await RoomModel.findById(maPhong).select('_id propertyId').lean();
  if (!phong) {
    throw new AppError(404, ERROR_CODES.ROOM_NOT_FOUND, 'Không tìm thấy phòng');
  }
  if (!await PropertyModel.exists({ _id: phong.propertyId, ownerId: maChuNha })) {
    throw new AppError(403, ERROR_CODES.PROPERTY_FORBIDDEN, 'Bạn không có quyền xem chỉ số của phòng này');
  }
  return truyVanDanhSachChiSo([phong._id], boLoc);
}

export function kiemTraKyGhiKhongTuongLai(kyGhi: string, thoiDiemGhi: Date) {
  if (kyGhi > formatPeriodInVietnamTime(thoiDiemGhi)) {
    throw new AppError(400, ERROR_CODES.METER_READING_INVALID, 'Không thể ghi chỉ số cho kỳ tương lai');
  }
}

// Kỳ liền trước tháng 1 là tháng 12 của năm trước.
function tinhKyThangTruoc(kyGhi: string): string {
  const nam = Number(kyGhi.slice(0, 4));
  const thang = Number(kyGhi.slice(5));

  return thang === 1
    ? `${String(nam - 1).padStart(4, '0')}-12`
    : `${kyGhi.slice(0, 4)}-${String(thang - 1).padStart(2, '0')}`;
}

// Ghi một kỳ tháng cho hợp đồng đang hoạt động của phòng thuộc chủ nhà đã xác thực.
export async function ghiChiSoMotPhong(maChuNha: string, duLieu: DuLieuGhiChiSo, thoiDiemGhi = new Date()) {
  const {
    roomId: maPhong,
    period: kyGhi,
    electricityCurrent: chiSoDienMoi,
    waterCurrent: chiSoNuocMoi,
  } = duLieu;
  kiemTraKyGhiKhongTuongLai(kyGhi, thoiDiemGhi);

  // Quyền sở hữu phòng được xác định qua nhà trọ mà phòng trực thuộc.
  const phong = await RoomModel.findById(maPhong).select('_id propertyId').lean();
  if (!phong) {
    throw new AppError(404, ERROR_CODES.ROOM_NOT_FOUND, 'Không tìm thấy phòng');
  }

  const nhaTro = await PropertyModel.findById(phong.propertyId).select('ownerId').lean();
  if (!nhaTro) {
    throw new AppError(404, ERROR_CODES.PROPERTY_NOT_FOUND, 'Không tìm thấy nhà trọ của phòng');
  }
  if (String(nhaTro.ownerId) !== maChuNha) {
    throw new AppError(403, ERROR_CODES.PROPERTY_FORBIDDEN, 'Bạn không có quyền ghi chỉ số cho phòng này');
  }

  const hopDong = await ContractModel.findOne({
    roomId: phong._id,
    ownerId: maChuNha,
    status: 'ACTIVE',
  }).select('_id').lean();
  if (!hopDong) {
    throw new AppError(404, ERROR_CODES.CONTRACT_NOT_FOUND, 'Phòng không có hợp đồng đang hoạt động');
  }

  const maHopDong = hopDong._id;
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(async () => {
      // Ghi trên cùng document với luồng kết thúc, giữ nguyên hợp đồng đã chọn khi retry.
      const hopDongDangHoatDong = await ContractModel.findOneAndUpdate(
        { _id: maHopDong, roomId: phong._id, ownerId: maChuNha, status: 'ACTIVE' },
        { $inc: { __v: 1 } },
        { session, timestamps: false },
      ).select('startDate').lean();
      if (!hopDongDangHoatDong) {
        throw new AppError(409, ERROR_CODES.CONTRACT_ALREADY_ENDED, 'Hợp đồng đã kết thúc trước khi ghi chỉ số');
      }

      const { startDate } = hopDongDangHoatDong;
      const kyDau = formatPeriodInVietnamTime(startDate);
      if (kyGhi < kyDau) {
        throw new AppError(400, ERROR_CODES.METER_READING_INVALID, 'Kỳ ghi chỉ số sớm hơn tháng bắt đầu hợp đồng');
      }
      if (startDate > thoiDiemGhi) {
        throw new AppError(400, ERROR_CODES.METER_READING_INVALID, 'Hợp đồng chưa đến thời điểm bắt đầu');
      }

      const banGhiTrung = await MeterReadingModel.exists({ contractId: maHopDong, period: kyGhi }).session(session);
      if (banGhiTrung) {
        throw new AppError(409, ERROR_CODES.METER_READING_DUPLICATE, 'Hợp đồng đã có chỉ số cho kỳ này');
      }

      const laKyDau = kyGhi === kyDau;
      const kyTruoc = laKyDau ? 'BASELINE' : tinhKyThangTruoc(kyGhi);
      const banGhiTruoc = await MeterReadingModel.findOne({
        contractId: maHopDong,
        readingType: laKyDau ? 'BASELINE' : 'MONTHLY',
        period: kyTruoc,
      }).select('electricityCurrent waterCurrent').session(session).lean();
      if (!banGhiTruoc) {
        throw new AppError(409, ERROR_CODES.METER_PERIOD_MISSING, laKyDau
          ? 'Hợp đồng chưa có chỉ số gốc'
          : `Cần ghi chỉ số kỳ ${kyTruoc} trước khi ghi kỳ ${kyGhi}`);
      }

      const { electricityCurrent: chiSoDienTruoc, waterCurrent: chiSoNuocTruoc } = banGhiTruoc;
      if (chiSoDienMoi < chiSoDienTruoc || chiSoNuocMoi < chiSoNuocTruoc) {
        throw new AppError(400, ERROR_CODES.METER_READING_INVALID, 'Chỉ số điện và nước mới phải từ chỉ số kỳ trước trở lên');
      }

      const [banGhi] = await MeterReadingModel.create([{
        roomId: phong._id,
        contractId: maHopDong,
        readingType: 'MONTHLY',
        period: kyGhi,
        electricityPrevious: chiSoDienTruoc,
        electricityCurrent: chiSoDienMoi,
        waterPrevious: chiSoNuocTruoc,
        waterCurrent: chiSoNuocMoi,
        recordedBy: maChuNha,
      }], { session });
      return banGhi;
    });
  } catch (loi) {
    // Unique index vẫn chặn được hai yêu cầu ghi cùng kỳ đến đồng thời.
    if (loi instanceof mongo.MongoServerError && loi.code === 11000) {
      throw new AppError(409, ERROR_CODES.METER_READING_DUPLICATE, 'Hợp đồng đã có chỉ số cho kỳ này');
    }
    throw loi;
  } finally {
    await session.endSession();
  }
}
