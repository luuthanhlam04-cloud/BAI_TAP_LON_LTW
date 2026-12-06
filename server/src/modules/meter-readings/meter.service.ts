import { mongo } from 'mongoose';
import type { z } from 'zod';
import { AppError } from '../../utils/AppError';
import { formatPeriodInVietnamTime } from '../../utils/date';
import { ERROR_CODES } from '../../utils/errorCodes';
import { ContractModel } from '../contracts/contract.model';
import { PropertyModel } from '../properties/property.model';
import { RoomModel } from '../rooms/room.model';
import { MeterReadingModel } from './meterReading.model';
import type { luocDoTaoChiSoCongTo } from './meter.validation';

type DuLieuGhiChiSo = z.infer<typeof luocDoTaoChiSoCongTo>;

// Kỳ liền trước tháng 1 là tháng 12 của năm trước.
function tinhKyThangTruoc(kyGhi: string): string {
  const nam = Number(kyGhi.slice(0, 4));
  const thang = Number(kyGhi.slice(5));

  return thang === 1
    ? `${String(nam - 1).padStart(4, '0')}-12`
    : `${kyGhi.slice(0, 4)}-${String(thang - 1).padStart(2, '0')}`;
}

// Ghi một kỳ tháng cho hợp đồng đang hoạt động của phòng thuộc chủ nhà đã xác thực.
export async function ghiChiSoMotPhong(maChuNha: string, duLieu: DuLieuGhiChiSo) {
  const {
    roomId: maPhong,
    period: kyGhi,
    electricityCurrent: chiSoDienMoi,
    waterCurrent: chiSoNuocMoi,
  } = duLieu;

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
  }).select('_id startDate').lean();
  if (!hopDong) {
    throw new AppError(404, ERROR_CODES.CONTRACT_NOT_FOUND, 'Phòng không có hợp đồng đang hoạt động');
  }

  const kyDau = formatPeriodInVietnamTime(hopDong.startDate);
  if (kyGhi < kyDau) {
    throw new AppError(400, ERROR_CODES.METER_READING_INVALID, 'Kỳ ghi chỉ số sớm hơn tháng bắt đầu hợp đồng');
  }

  const banGhiTrung = await MeterReadingModel.exists({ contractId: hopDong._id, period: kyGhi });
  if (banGhiTrung) {
    throw new AppError(409, ERROR_CODES.METER_READING_DUPLICATE, 'Hợp đồng đã có chỉ số cho kỳ này');
  }

  // Kỳ đầu dùng chỉ số gốc. Các kỳ sau phải có bản ghi của đúng tháng liền trước trong cùng hợp đồng.
  const laKyDau = kyGhi === kyDau;
  const kyTruoc = laKyDau ? 'BASELINE' : tinhKyThangTruoc(kyGhi);
  const banGhiTruoc = await MeterReadingModel.findOne({
    contractId: hopDong._id,
    readingType: laKyDau ? 'BASELINE' : 'MONTHLY',
    period: kyTruoc,
  }).select('electricityCurrent waterCurrent').lean();
  if (!banGhiTruoc) {
    throw new AppError(409, ERROR_CODES.METER_PERIOD_MISSING, laKyDau
      ? 'Hợp đồng chưa có chỉ số gốc'
      : `Cần ghi chỉ số kỳ ${kyTruoc} trước khi ghi kỳ ${kyGhi}`);
  }

  const { electricityCurrent: chiSoDienTruoc, waterCurrent: chiSoNuocTruoc } = banGhiTruoc;
  if (chiSoDienMoi < chiSoDienTruoc || chiSoNuocMoi < chiSoNuocTruoc) {
    throw new AppError(400, ERROR_CODES.METER_READING_INVALID, 'Chỉ số điện và nước mới phải từ chỉ số kỳ trước trở lên');
  }

  try {
    return await MeterReadingModel.create({
      roomId: phong._id,
      contractId: hopDong._id,
      readingType: 'MONTHLY',
      period: kyGhi,
      electricityPrevious: chiSoDienTruoc,
      electricityCurrent: chiSoDienMoi,
      waterPrevious: chiSoNuocTruoc,
      waterCurrent: chiSoNuocMoi,
      recordedBy: maChuNha,
    });
  } catch (loi) {
    // Unique index vẫn chặn được hai yêu cầu ghi cùng kỳ đến đồng thời.
    if (loi instanceof mongo.MongoServerError && loi.code === 11000) {
      throw new AppError(409, ERROR_CODES.METER_READING_DUPLICATE, 'Hợp đồng đã có chỉ số cho kỳ này');
    }
    throw loi;
  }
}
