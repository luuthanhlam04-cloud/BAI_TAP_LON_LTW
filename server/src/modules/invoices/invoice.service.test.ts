import mongoose from 'mongoose';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseBusinessDate } from '../../utils/date';
import { ERROR_CODES } from '../../utils/errorCodes';
import { ContractModel } from '../contracts/contract.model';
import { MeterReadingModel } from '../meter-readings/meterReading.model';
import { PropertyModel } from '../properties/property.model';
import { RoomModel } from '../rooms/room.model';
import { UserModel } from '../users/user.model';
import { InvoiceModel } from './invoice.model';
import { layChiTietHoaDon, taoHoaDonMotPhong } from './invoice.service';

const maPhong = new mongoose.Types.ObjectId();
const maNhaTro = new mongoose.Types.ObjectId();
const maHopDong = new mongoose.Types.ObjectId();
const maNguoiThue = new mongoose.Types.ObjectId();
const maHoaDon = new mongoose.Types.ObjectId();
const chuNha = { sub: new mongoose.Types.ObjectId().toString(), role: 'OWNER' as const };
const duLieu = { roomId: String(maPhong), period: '2026-02', dueDate: parseBusinessDate('2026-03-10') };
const giaHopDong = { rentPrice: 1_200_000, electricityUnitPrice: 3_500, waterUnitPrice: 12_000, serviceFee: 50_000 };
const chiSo = { electricityPrevious: 120, electricityCurrent: 125, waterPrevious: 50, waterCurrent: 53 };
// 5 × 3.500 tiền điện và 3 × 12.000 tiền nước, cộng tiền phòng và phí dịch vụ.
const bangTien = {
  rentAmount: 1_200_000,
  electricity: { previous: 120, current: 125, usage: 5, unitPrice: 3_500, amount: 17_500 },
  water: { previous: 50, current: 53, usage: 3, unitPrice: 12_000, amount: 36_000 },
  serviceFee: 50_000,
  totalAmount: 1_303_500,
};

function truyVan<T>(ketQua: T) {
  return {
    select: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(ketQua),
  };
}

describe('Phát hành và đọc snapshot hóa đơn', () => {
  let phong: { _id: typeof maPhong; propertyId: typeof maNhaTro; name: string } & typeof giaHopDong;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(parseBusinessDate('2026-03-02'));
    phong = { _id: maPhong, propertyId: maNhaTro, name: 'P101', ...giaHopDong, rentPrice: 2_000_000 };
    vi.spyOn(RoomModel, 'findById').mockReturnValue(truyVan(phong) as never);
    vi.spyOn(PropertyModel, 'findById').mockReturnValue(truyVan({ ownerId: chuNha.sub }) as never);
    vi.spyOn(ContractModel, 'find').mockReturnValue(truyVan([{ _id: maHopDong, tenantId: maNguoiThue, ...giaHopDong }]) as never);
    vi.spyOn(MeterReadingModel, 'findOne').mockReturnValue(truyVan(chiSo) as never);
    vi.spyOn(InvoiceModel, 'exists').mockResolvedValue(null);
    vi.spyOn(InvoiceModel, 'create').mockImplementation(async (duLieuLuu) => (
      { ...duLieuLuu, _id: maHoaDon } as never
    ));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('lấy chỉ số đúng kỳ và tính các khoản theo giá hợp đồng', async () => {
    const hoaDon = await taoHoaDonMotPhong(chuNha, duLieu);

    expect(MeterReadingModel.findOne).toHaveBeenCalledWith({
      roomId: maPhong, contractId: maHopDong, period: duLieu.period, readingType: 'MONTHLY',
    });
    expect(InvoiceModel.create).toHaveBeenCalledWith({
      roomId: maPhong,
      contractId: maHopDong,
      ownerId: chuNha.sub,
      tenantId: maNguoiThue,
      period: duLieu.period,
      dueDate: duLieu.dueDate,
      status: 'UNPAID',
      ...bangTien,
    });
    expect(hoaDon).toMatchObject(bangTien);
  });

  it('từ chối phát hành khi chưa có chỉ số tháng', async () => {
    vi.mocked(MeterReadingModel.findOne).mockReturnValue(truyVan(null) as never);
    await expect(taoHoaDonMotPhong(chuNha, duLieu)).rejects.toMatchObject({
      status: 409, code: ERROR_CODES.METER_PERIOD_MISSING,
    });
    expect(InvoiceModel.create).not.toHaveBeenCalled();
  });

  it('từ chối hóa đơn trùng phòng và kỳ', async () => {
    vi.mocked(InvoiceModel.exists).mockResolvedValue({ _id: maHoaDon });
    await expect(taoHoaDonMotPhong(chuNha, duLieu)).rejects.toMatchObject({
      status: 409, code: ERROR_CODES.INVOICE_DUPLICATE,
    });
    expect(InvoiceModel.exists).toHaveBeenCalledWith({ roomId: maPhong, period: duLieu.period });
    expect(InvoiceModel.create).not.toHaveBeenCalled();
  });

  it('giữ snapshot và tổng tiền khi đọc lại sau khi giá phòng thay đổi', async () => {
    const hoaDonDaLuu = await taoHoaDonMotPhong(chuNha, duLieu);
    Object.assign(phong, { rentPrice: 3_000_000, electricityUnitPrice: 5_000, waterUnitPrice: 20_000, serviceFee: 100_000 });
    vi.spyOn(InvoiceModel, 'findOne').mockReturnValue(truyVan(hoaDonDaLuu) as never);
    vi.spyOn(RoomModel, 'find').mockReturnValue(truyVan([phong]) as never);
    vi.spyOn(UserModel, 'find').mockReturnValue(truyVan([{ _id: maNguoiThue, fullName: 'Người thuê mẫu' }]) as never);

    const chiTiet = await layChiTietHoaDon(chuNha, String(maHoaDon));

    expect(InvoiceModel.findOne).toHaveBeenCalledWith({ _id: String(maHoaDon), ownerId: chuNha.sub });
    expect(chiTiet).toMatchObject({ ...bangTien, room: { name: phong.name } });
    expect(InvoiceModel.create).toHaveBeenCalledTimes(1);
  });
});
