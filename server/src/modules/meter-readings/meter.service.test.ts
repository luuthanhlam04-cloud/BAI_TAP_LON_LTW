import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { parseBusinessDate } from '../../utils/date';
import { ERROR_CODES } from '../../utils/errorCodes';
import { ContractModel } from '../contracts/contract.model';
import { PropertyModel } from '../properties/property.model';
import { RoomModel } from '../rooms/room.model';
import { ghiChiSoMotPhong } from './meter.service';
import { MeterReadingModel } from './meterReading.model';

const maChuNha = new mongoose.Types.ObjectId().toString();
const maPhong = new mongoose.Types.ObjectId();
const maNhaTro = new mongoose.Types.ObjectId();
const maHopDong = new mongoose.Types.ObjectId();
const ngayGhi = parseBusinessDate('2026-03-01');
const duLieu = { roomId: String(maPhong), period: '2026-02', electricityCurrent: 125, waterCurrent: 55 };

function truyVan<T>(ketQua: T) {
  return {
    select: vi.fn().mockReturnThis(),
    session: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(ketQua),
  };
}

describe('Ghi chỉ số theo hợp đồng', () => {
  beforeEach(() => {
    const phien = {
      withTransaction: vi.fn(async (xuLy: () => Promise<unknown>) => xuLy()),
      endSession: vi.fn().mockResolvedValue(undefined),
    };
    vi.spyOn(mongoose, 'startSession').mockResolvedValue(phien as unknown as mongoose.ClientSession);
    vi.spyOn(RoomModel, 'findById').mockReturnValue(truyVan({ _id: maPhong, propertyId: maNhaTro }) as never);
    vi.spyOn(PropertyModel, 'findById').mockReturnValue(truyVan({ ownerId: maChuNha }) as never);
    vi.spyOn(ContractModel, 'findOne').mockReturnValue(truyVan({ _id: maHopDong }) as never);
    vi.spyOn(ContractModel, 'findOneAndUpdate').mockReturnValue(
      truyVan({ startDate: parseBusinessDate('2026-01-01') }) as never,
    );
    vi.spyOn(MeterReadingModel, 'exists').mockReturnValue({
      session: vi.fn().mockResolvedValue(null),
    } as never);
    vi.spyOn(MeterReadingModel, 'findOne').mockReturnValue(
      truyVan({ electricityCurrent: 120, waterCurrent: 50 }) as never,
    );
    vi.spyOn(MeterReadingModel, 'create').mockResolvedValue([{ _id: new mongoose.Types.ObjectId() }] as never);
  });

  it.each([
    ['2026-01', 'BASELINE', 'BASELINE'],
    ['2026-02', 'MONTHLY', '2026-01'],
  ])('ghi kỳ %s từ bản ghi %s của cùng hợp đồng', async (period, readingType, kyTruoc) => {
    await ghiChiSoMotPhong(maChuNha, { ...duLieu, period }, ngayGhi);

    expect(MeterReadingModel.findOne).toHaveBeenCalledWith({ contractId: maHopDong, readingType, period: kyTruoc });
    expect(MeterReadingModel.create).toHaveBeenCalledWith([{
      roomId: maPhong,
      contractId: maHopDong,
      period,
      readingType: 'MONTHLY',
      electricityPrevious: 120,
      electricityCurrent: 125,
      waterPrevious: 50,
      waterCurrent: 55,
      recordedBy: maChuNha,
    }], { session: expect.anything() });
  });

  it.each([
    ['điện', { electricityCurrent: 119 }],
    ['nước', { waterCurrent: 49 }],
  ] as const)('từ chối chỉ số %s giảm và không ghi bản mới', async (_loai, chiSo) => {
    await expect(ghiChiSoMotPhong(maChuNha, { ...duLieu, ...chiSo }, ngayGhi)).rejects.toMatchObject({
      status: 400, code: ERROR_CODES.METER_READING_INVALID,
    });
    expect(MeterReadingModel.create).not.toHaveBeenCalled();
  });

  it('từ chối kỳ đã có chỉ số của cùng hợp đồng', async () => {
    vi.mocked(MeterReadingModel.exists).mockReturnValue({
      session: vi.fn().mockResolvedValue({ _id: new mongoose.Types.ObjectId() }),
    } as never);
    await expect(ghiChiSoMotPhong(maChuNha, duLieu, ngayGhi)).rejects.toMatchObject({
      status: 409, code: ERROR_CODES.METER_READING_DUPLICATE,
    });
    expect(MeterReadingModel.exists).toHaveBeenCalledWith({ contractId: maHopDong, period: duLieu.period });
    expect(MeterReadingModel.create).not.toHaveBeenCalled();
  });

  it('từ chối ghi khi thiếu kỳ liền trước', async () => {
    vi.mocked(MeterReadingModel.findOne).mockReturnValue(truyVan(null) as never);
    await expect(ghiChiSoMotPhong(maChuNha, duLieu, ngayGhi)).rejects.toMatchObject({
      status: 409, code: ERROR_CODES.METER_PERIOD_MISSING,
    });
    expect(MeterReadingModel.findOne).toHaveBeenCalledWith({
      contractId: maHopDong, readingType: 'MONTHLY', period: '2026-01',
    });
    expect(MeterReadingModel.create).not.toHaveBeenCalled();
  });
});
