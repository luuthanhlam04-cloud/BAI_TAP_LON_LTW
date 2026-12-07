import { mongo } from 'mongoose';
import { ZodError } from 'zod';
import type { AuthenticatedUser } from '../../types/express';
import { AppError } from '../../utils/AppError';
import { buildPaginationMeta } from '../../utils/apiResponse';
import { APP_TIMEZONE, parseBusinessDate } from '../../utils/date';
import { ERROR_CODES, type ErrorCode } from '../../utils/errorCodes';
import { isValidObjectId } from '../../utils/objectId';
import { ContractModel } from '../contracts/contract.model';
import { MeterReadingModel } from '../meter-readings/meterReading.model';
import { PropertyModel } from '../properties/property.model';
import { RoomModel } from '../rooms/room.model';
import { UserModel } from '../users/user.model';
import { tinhTienHoaDon } from './invoice.calculation';
import { InvoiceModel } from './invoice.model';
import {
  luocDoMaPhongHoaDon,
  type BoLocHoaDon,
  type DuLieuTaoHoaDon,
  type DuLieuTaoHoaDonHangLoat,
} from './invoice.validation';

type NguoiDungHoaDon = Pick<AuthenticatedUser, 'sub' | 'role'> | undefined;
type KetQuaTaoHoaDon =
  | { roomId: string; success: true; invoiceId: string }
  | { roomId: string | null; success: false; error: { code: ErrorCode; message: string } };

const dinhDangNgayVietNam = new Intl.DateTimeFormat('sv-SE', {
  timeZone: APP_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

// Dùng mốc đầu các ngày theo giờ Việt Nam để xét ngày bắt đầu và ngày kết thúc hợp đồng.
function layMocKyHoaDon(ky: string) {
  const [nam, thang] = ky.split('-').map(Number);
  const soNgay = new Date(Date.UTC(nam, thang, 0)).getUTCDate();
  return {
    dauKy: parseBusinessDate(`${ky}-01`),
    dauNgayThuHai: parseBusinessDate(`${ky}-02`),
    dauNgayCuoi: parseBusinessDate(`${ky}-${soNgay}`),
  };
}

// Phạm vi hóa đơn được xác định từ danh tính đã xác thực.
function layMaNguoiDung(nguoiDung: NguoiDungHoaDon) {
  if (!nguoiDung || !isValidObjectId(nguoiDung.sub)) {
    throw new AppError(401, ERROR_CODES.AUTH_UNAUTHORIZED, 'Cần đăng nhập để truy cập hóa đơn');
  }
  return nguoiDung.sub;
}

// Chỉ chủ nhà được phát hành hóa đơn, kể cả khi gọi service từ luồng khác.
function layMaChuNha(nguoiDung: NguoiDungHoaDon) {
  const maNguoiDung = layMaNguoiDung(nguoiDung);
  if (nguoiDung?.role !== 'OWNER') {
    throw new AppError(403, ERROR_CODES.AUTH_FORBIDDEN, 'Chỉ chủ nhà được phát hành hóa đơn');
  }
  return maNguoiDung;
}

// Xét kỳ chung một lần để mọi phòng trong lô dùng cùng mốc ngày Việt Nam.
function kiemTraKyPhatHanh(ky: string) {
  const mocKy = layMocKyHoaDon(ky);
  const hienTai = new Date();
  if (hienTai < mocKy.dauKy) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Chưa thể phát hành hóa đơn cho kỳ tương lai');
  }
  if (hienTai < mocKy.dauNgayCuoi) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Kỳ này chỉ đủ điều kiện phát hành từ ngày cuối tháng');
  }
  return mocKy;
}

// Phát hành hóa đơn từ dữ liệu thuộc cùng phòng, hợp đồng và kỳ.
async function luuHoaDonMotPhong(
  maChuNha: string,
  { roomId: maPhong, period: ky, dueDate: hanThanhToan }: DuLieuTaoHoaDon,
  { dauNgayThuHai, dauNgayCuoi }: ReturnType<typeof layMocKyHoaDon>,
) {

  const phong = await RoomModel.findById(maPhong).select('_id propertyId').lean();
  if (!phong) {
    throw new AppError(404, ERROR_CODES.ROOM_NOT_FOUND, 'Không tìm thấy phòng');
  }
  const nhaTro = await PropertyModel.findById(phong.propertyId).select('ownerId').lean();
  if (!nhaTro) {
    throw new AppError(404, ERROR_CODES.PROPERTY_NOT_FOUND, 'Không tìm thấy nhà trọ của phòng');
  }
  if (String(nhaTro.ownerId) !== maChuNha) {
    throw new AppError(403, ERROR_CODES.PROPERTY_FORBIDDEN, 'Bạn không có quyền phát hành hóa đơn cho phòng này');
  }

  // Hợp đồng đã kết thúc vẫn dùng được cho kỳ lịch sử nếu còn hiệu lực vào ngày cuối kỳ.
  const cacHopDong = await ContractModel.find({
    roomId: phong._id,
    ownerId: maChuNha,
    startDate: { $lt: dauNgayThuHai },
    $or: [
      { status: 'ACTIVE', actualEndDate: null },
      { status: 'ENDED', actualEndDate: { $gte: dauNgayCuoi } },
    ],
  }).select('_id tenantId rentPrice electricityUnitPrice waterUnitPrice serviceFee').limit(2).lean();
  if (cacHopDong.length > 1) {
    throw new AppError(409, ERROR_CODES.VALIDATION_ERROR, 'Có nhiều hợp đồng cùng bao phủ kỳ hóa đơn của phòng');
  }
  const [hopDong] = cacHopDong;
  if (!hopDong) {
    throw new AppError(404, ERROR_CODES.CONTRACT_NOT_FOUND, 'Không tìm thấy hợp đồng bao phủ trọn kỳ hóa đơn');
  }

  const chiSo = await MeterReadingModel.findOne({
    roomId: phong._id,
    contractId: hopDong._id,
    period: ky,
    readingType: 'MONTHLY',
  }).select('electricityPrevious electricityCurrent waterPrevious waterCurrent').lean();
  if (!chiSo) {
    throw new AppError(409, ERROR_CODES.METER_PERIOD_MISSING, 'Chưa có bản ghi chỉ số tháng của hợp đồng cho kỳ này');
  }
  if (await InvoiceModel.exists({ roomId: phong._id, period: ky })) {
    throw new AppError(409, ERROR_CODES.INVOICE_DUPLICATE, 'Hóa đơn kỳ này đã tồn tại');
  }

  let bangTien: ReturnType<typeof tinhTienHoaDon>;
  try {
    bangTien = tinhTienHoaDon(hopDong, chiSo);
  } catch (loi) {
    if (loi instanceof ZodError || loi instanceof RangeError) {
      const thongBao = loi instanceof ZodError ? loi.issues[0]?.message : loi.message;
      throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, thongBao ?? 'Dữ liệu tính hóa đơn không hợp lệ');
    }
    throw loi;
  }

  // Unique index xử lý cả trường hợp hai yêu cầu vượt qua kiểm tra trùng cùng lúc.
  try {
    return await InvoiceModel.create({
      roomId: phong._id,
      contractId: hopDong._id,
      tenantId: hopDong.tenantId,
      ownerId: maChuNha,
      period: ky,
      dueDate: hanThanhToan,
      status: 'UNPAID',
      ...bangTien,
    });
  } catch (loi) {
    if (loi instanceof mongo.MongoServerError && loi.code === 11000) {
      throw new AppError(409, ERROR_CODES.INVOICE_DUPLICATE, 'Hóa đơn kỳ này đã tồn tại');
    }
    throw loi;
  }
}

export async function taoHoaDonMotPhong(nguoiDung: NguoiDungHoaDon, duLieu: DuLieuTaoHoaDon) {
  const maChuNha = layMaChuNha(nguoiDung);
  return luuHoaDonMotPhong(maChuNha, duLieu, kiemTraKyPhatHanh(duLieu.period));
}

// Lưu từng phòng độc lập và giữ nguyên vị trí của mỗi kết quả trong yêu cầu.
export async function taoHoaDonHangLoat(
  nguoiDung: NguoiDungHoaDon,
  { roomIds: cacMaPhong, period: ky, dueDate: hanThanhToan }: DuLieuTaoHoaDonHangLoat,
  requestId: string,
) {
  const maChuNha = layMaChuNha(nguoiDung);
  const mocKy = kiemTraKyPhatHanh(ky);
  const ketQua: KetQuaTaoHoaDon[] = [];
  let soThanhCong = 0;

  for (const [viTri, maPhongTho] of cacMaPhong.entries()) {
    const maPhong = luocDoMaPhongHoaDon.safeParse(maPhongTho);
    if (!maPhong.success) {
      ketQua.push({
        roomId: null,
        success: false,
        error: { code: ERROR_CODES.VALIDATION_ERROR, message: 'Mã phòng không hợp lệ' },
      });
      continue;
    }

    try {
      const hoaDon = await luuHoaDonMotPhong(maChuNha, {
        roomId: maPhong.data, period: ky, dueDate: hanThanhToan,
      }, mocKy);
      ketQua.push({ roomId: maPhong.data, success: true, invoiceId: String(hoaDon._id) });
      soThanhCong += 1;
    } catch (loi) {
      const loiNghiepVu = loi instanceof AppError && loi.status < 500;
      if (!loiNghiepVu) {
        const loaiLoiMongo = loi instanceof mongo.MongoServerError;
        console.error('[BillingBulkRowError]', {
          requestId,
          operation: 'invoices.generate-bulk',
          period: ky,
          row: viTri + 1,
          errorType: loaiLoiMongo ? 'MongoServerError' : loi instanceof AppError ? 'AppError' : 'UnexpectedError',
          ...(loaiLoiMongo && typeof loi.code === 'number' && Number.isSafeInteger(loi.code)
            ? { technicalCode: loi.code }
            : {}),
        });
      }
      const thongTinLoi = loiNghiepVu
        ? { code: loi.code, message: loi.message }
        : { code: ERROR_CODES.INTERNAL_ERROR, message: 'Không thể phát hành hóa đơn cho phòng này' };
      ketQua.push({ roomId: maPhong.data, success: false, error: thongTinLoi });
    }
  }

  return {
    data: ketQua,
    meta: { total: cacMaPhong.length, succeeded: soThanhCong, failed: cacMaPhong.length - soThanhCong },
  };
}

// Chủ nhà và người thuê chỉ truy vấn hóa đơn gắn với ID của chính mình.
function layPhamViHoaDon(nguoiDung: NguoiDungHoaDon) {
  const maNguoiDung = layMaNguoiDung(nguoiDung);
  if (nguoiDung?.role === 'OWNER') return { ownerId: maNguoiDung };
  if (nguoiDung?.role === 'TENANT') return { tenantId: maNguoiDung };
  throw new AppError(403, ERROR_CODES.AUTH_FORBIDDEN, 'Bạn không có quyền xem hóa đơn');
}

// Chỉ đánh dấu quá hạn sau khi qua hết ngày đến hạn theo giờ Việt Nam.
function themTinhTrangQuaHan<T extends { status: string; dueDate: Date }>(hoaDon: T, dauNgay: Date) {
  return { ...hoaDon, isOverdue: hoaDon.status === 'UNPAID' && hoaDon.dueDate < dauNgay };
}

async function themThongTinHoaDonChuNha<T extends { roomId: unknown; tenantId: unknown }>(cacHoaDon: T[]) {
  if (!cacHoaDon.length) return [];

  const maPhong = [...new Set(cacHoaDon.map((hoaDon) => String(hoaDon.roomId)))];
  const maNguoiThue = [...new Set(cacHoaDon.map((hoaDon) => String(hoaDon.tenantId)))];
  const [cacPhong, cacNguoiThue] = await Promise.all([
    RoomModel.find({ _id: { $in: maPhong } }).select('name').lean(),
    UserModel.find({ _id: { $in: maNguoiThue } }).select('fullName phone').lean(),
  ]);
  const phongTheoMa = new Map(cacPhong.map((phong) => [String(phong._id), { name: phong.name }]));
  const nguoiThueTheoMa = new Map(cacNguoiThue.map((nguoiThue) => [
    String(nguoiThue._id), { fullName: nguoiThue.fullName, phone: nguoiThue.phone },
  ]));

  return cacHoaDon.map((hoaDon) => {
    const roomId = String(hoaDon.roomId);
    const tenantId = String(hoaDon.tenantId);
    return {
      ...hoaDon, roomId, tenantId,
      room: phongTheoMa.get(roomId) ?? null,
      tenant: nguoiThueTheoMa.get(tenantId) ?? null,
    };
  });
}

// Lọc và phân trang trong phạm vi quyền trước khi đưa kết quả ra API.
export async function lietKeHoaDon(nguoiDung: NguoiDungHoaDon, boLoc: BoLocHoaDon) {
  const phamVi = layPhamViHoaDon(nguoiDung);
  const { page: trang, limit: gioiHan, period: ky, status: trangThai } = boLoc;
  const truyVan = { ...phamVi, ...(ky && { period: ky }), ...(trangThai && { status: trangThai }) };
  const dauNgay = parseBusinessDate(dinhDangNgayVietNam.format(new Date()));
  const tongSo = await InvoiceModel.countDocuments(truyVan);
  const viTri = (trang - 1) * gioiHan;
  const cacHoaDon = viTri < tongSo
    ? await InvoiceModel.find(truyVan).sort({ period: -1, issuedAt: -1, _id: -1 }).skip(viTri).limit(gioiHan).lean()
    : [];

  const duLieu = cacHoaDon.map((hoaDon) => themTinhTrangQuaHan(hoaDon, dauNgay));
  return {
    data: nguoiDung?.role === 'OWNER' ? await themThongTinHoaDonChuNha(duLieu) : duLieu,
    meta: buildPaginationMeta(trang, gioiHan, tongSo),
  };
}

// Chỉ đọc chi tiết thuộc phạm vi quyền. Tra cứu tồn tại để phân biệt 403 và 404.
export async function layChiTietHoaDon(nguoiDung: NguoiDungHoaDon, maHoaDon: string) {
  const phamVi = layPhamViHoaDon(nguoiDung);
  const hoaDon = await InvoiceModel.findOne({ _id: maHoaDon, ...phamVi }).lean();
  if (!hoaDon) {
    if (await InvoiceModel.exists({ _id: maHoaDon })) {
      throw new AppError(403, ERROR_CODES.AUTH_FORBIDDEN, 'Bạn không có quyền xem hóa đơn này');
    }
    throw new AppError(404, ERROR_CODES.INVOICE_NOT_FOUND, 'Không tìm thấy hóa đơn');
  }

  const dauNgay = parseBusinessDate(dinhDangNgayVietNam.format(new Date()));
  const duLieu = themTinhTrangQuaHan(hoaDon, dauNgay);
  if (nguoiDung?.role === 'OWNER') {
    const [chiTiet] = await themThongTinHoaDonChuNha([duLieu]);
    return chiTiet;
  }
  return duLieu;
}
