import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../../app';
import { env } from '../../config/env';
import { parseBusinessDate } from '../../utils/date';
import { ERROR_CODES } from '../../utils/errorCodes';
import { ContractModel } from '../contracts/contract.model';
import { MeterReadingModel } from '../meter-readings/meterReading.model';
import { PropertyModel } from '../properties/property.model';
import { RoomModel } from '../rooms/room.model';
import { UserModel } from '../users/user.model';
import { InvoiceModel } from './invoice.model';

const taoMa = () => new mongoose.Types.ObjectId().toString();
const chuNha = { _id: taoMa(), role: 'OWNER', isActive: true };
const chuNhaKhac = { _id: taoMa(), role: 'OWNER', isActive: true };
const nguoiThue = { _id: taoMa(), role: 'TENANT', isActive: true, fullName: 'Người thuê mẫu' };
const taiKhoan = [chuNha, chuNhaKhac, nguoiThue];
const nhaTro = { _id: taoMa(), ownerId: chuNha._id };
const nhaTroKhac = { _id: taoMa(), ownerId: chuNhaKhac._id };
const phong = { _id: taoMa(), propertyId: nhaTro._id, name: 'P101' };
const phongKhac = { _id: taoMa(), propertyId: nhaTroKhac._id, name: 'P201' };
const hopDong = {
  _id: taoMa(), roomId: phong._id, ownerId: chuNha._id, tenantId: nguoiThue._id, status: 'ACTIVE',
  startDate: parseBusinessDate('2026-01-01'), rentPrice: 1_200_000,
  electricityUnitPrice: 3_500, waterUnitPrice: 12_000, serviceFee: 50_000,
};
const duLieuChiSo = { roomId: phong._id, electricityCurrent: 125, waterCurrent: 53, period: '2026-01' };
const duLieuHoaDon = { roomId: phong._id, period: '2026-01', dueDate: '2026-02-10' };
const duongDanChiSo = '/api/v1/meter-readings';
const duongDanHoaDon = '/api/v1/invoices';
type BanGhi = Record<string, unknown>;

function token(nguoiDung: typeof chuNha) {
  return `Bearer ${jwt.sign({ sub: nguoiDung._id, role: nguoiDung.role }, env.JWT_SECRET, { expiresIn: '1h' })}`;
}

function khop(banGhi: BanGhi, dieuKien: BanGhi) {
  return Object.entries(dieuKien).every(([truong, giaTri]) => banGhi[truong] === giaTri);
}

function truyVan<T>(ketQua: T) {
  return {
    select: vi.fn().mockReturnThis(),
    session: vi.fn().mockReturnThis(),
    sort: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(ketQua),
  };
}

function mongDoiLoi(phanHoi: request.Response, status: number, code: string) {
  expect(phanHoi.status).toBe(status);
  expect(phanHoi.body).toMatchObject({ success: false, error: { code } });
}

describe('Billing API qua router và service thật', () => {
  let chiSo: BanGhi[];
  let hoaDon: BanGhi[];

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(parseBusinessDate('2026-03-02'));
    chiSo = [{
      _id: taoMa(), roomId: phong._id, contractId: hopDong._id, readingType: 'BASELINE', period: 'BASELINE',
      electricityCurrent: 120, waterCurrent: 50,
    }];
    hoaDon = [];

    const phien = {
      withTransaction: vi.fn(async (xuLy: () => Promise<unknown>) => xuLy()),
      endSession: vi.fn().mockResolvedValue(undefined),
    };
    vi.spyOn(mongoose, 'startSession').mockResolvedValue(phien as unknown as mongoose.ClientSession);
    vi.spyOn(UserModel, 'findById').mockImplementation((id) => truyVan(taiKhoan.find((user) => user._id === id)) as never);
    vi.spyOn(UserModel, 'find').mockReturnValue(truyVan([nguoiThue]) as never);
    vi.spyOn(RoomModel, 'findById').mockImplementation((id) => (
      truyVan([phong, phongKhac].find((muc) => muc._id === id)) as never
    ));
    vi.spyOn(RoomModel, 'find').mockReturnValue(truyVan([phong]) as never);
    vi.spyOn(PropertyModel, 'findById').mockImplementation((id) => (
      truyVan([nhaTro, nhaTroKhac].find((muc) => muc._id === id)) as never
    ));
    // Chọn overload nhận filter hoặc mảng tài liệu như service đang gọi.
    const timHopDong = (dieuKien: BanGhi) => truyVan(khop(hopDong, dieuKien) ? hopDong : null);
    vi.spyOn(ContractModel, 'findOne').mockImplementation(timHopDong as never);
    vi.spyOn(ContractModel, 'findOneAndUpdate').mockImplementation(timHopDong as never);
    vi.spyOn(ContractModel, 'find').mockImplementation(((dieuKien: BanGhi) => (
      truyVan(dieuKien.roomId === phong._id && dieuKien.ownerId === chuNha._id ? [hopDong] : [])
    )) as never);
    vi.spyOn(MeterReadingModel, 'findOne').mockImplementation(((dieuKien: BanGhi) => (
      truyVan(chiSo.find((muc) => khop(muc, dieuKien)) ?? null)
    )) as never);
    vi.spyOn(MeterReadingModel, 'exists').mockImplementation(((dieuKien: BanGhi) => ({
      session: vi.fn().mockResolvedValue(chiSo.find((muc) => khop(muc, dieuKien)) ?? null),
    })) as never);
    vi.spyOn(MeterReadingModel, 'create').mockImplementation((async ([duLieu]: BanGhi[]) => {
      const banGhi = { ...duLieu, _id: taoMa(), recordedAt: new Date() };
      chiSo.push(banGhi);
      return [banGhi];
    }) as never);
    const locHoaDon = (dieuKien: BanGhi) => hoaDon.filter((muc) => khop(muc, dieuKien));
    vi.spyOn(InvoiceModel, 'exists').mockImplementation((async (dieuKien: BanGhi) => locHoaDon(dieuKien)[0] ?? null) as never);
    vi.spyOn(InvoiceModel, 'findOne').mockImplementation(((dieuKien: BanGhi) => truyVan(locHoaDon(dieuKien)[0] ?? null)) as never);
    vi.spyOn(InvoiceModel, 'countDocuments').mockImplementation((async (dieuKien: BanGhi) => locHoaDon(dieuKien).length) as never);
    vi.spyOn(InvoiceModel, 'find').mockImplementation(((dieuKien: BanGhi) => truyVan(locHoaDon(dieuKien))) as never);
    vi.spyOn(InvoiceModel, 'create').mockImplementation(async (duLieu) => {
      const banGhi = { ...duLieu, _id: taoMa() };
      hoaDon.push(banGhi);
      return banGhi as never;
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function ghi(duLieu = duLieuChiSo, nguoiDung = chuNha) {
    return request(app).post(duongDanChiSo).set('Authorization', token(nguoiDung)).send(duLieu);
  }

  function phatHanh(duLieu: typeof duLieuHoaDon & { totalAmount?: number } = duLieuHoaDon, nguoiDung = chuNha) {
    return request(app).post(`${duongDanHoaDon}/generate`).set('Authorization', token(nguoiDung)).send(duLieu);
  }

  it('ghi chỉ số rồi phát hành từ chỉ số vừa lưu, bỏ qua totalAmount giả và từ chối yêu cầu trùng', async () => {
    const chiSoMoi = await ghi();
    expect(chiSoMoi.status).toBe(201);
    expect(chiSoMoi.body.data).toMatchObject({
      ...duLieuChiSo, contractId: hopDong._id, electricityPrevious: 120, waterPrevious: 50,
    });
    const hoaDonMoi = await phatHanh({ ...duLieuHoaDon, totalAmount: 1 });
    expect(hoaDonMoi.status).toBe(201);
    const bangTien = {
      rentAmount: 1_200_000, electricity: { amount: 17_500 }, water: { amount: 36_000 },
      serviceFee: 50_000, totalAmount: 1_303_500,
    };
    expect(hoaDonMoi.body.data).toMatchObject({ period: duLieuHoaDon.period, ...bangTien });
    expect(hoaDon[0]).toMatchObject(bangTien);

    mongDoiLoi(await ghi(), 409, ERROR_CODES.METER_READING_DUPLICATE);
    mongDoiLoi(await phatHanh(), 409, ERROR_CODES.INVOICE_DUPLICATE);
    expect(MeterReadingModel.create).toHaveBeenCalledTimes(1);
    expect(InvoiceModel.create).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['điện âm', { electricityCurrent: -1 }, ERROR_CODES.VALIDATION_ERROR],
    ['nước âm', { waterCurrent: -1 }, ERROR_CODES.VALIDATION_ERROR],
    ['điện giảm', { electricityCurrent: 119 }, ERROR_CODES.METER_READING_INVALID],
    ['nước giảm', { waterCurrent: 49 }, ERROR_CODES.METER_READING_INVALID],
  ] as const)('trả 400 khi chỉ số %s', async (_ten, chiSoMoi, code) => {
    mongDoiLoi(await ghi({ ...duLieuChiSo, ...chiSoMoi }), 400, code);
    expect(MeterReadingModel.create).not.toHaveBeenCalled();
  });

  it('chặn ghi chỉ số khi thiếu kỳ liền trước, rồi chặn phát hành vì thiếu chỉ số tháng', async () => {
    const period = '2026-02';
    mongDoiLoi(await ghi({ ...duLieuChiSo, period }), 409, ERROR_CODES.METER_PERIOD_MISSING);
    mongDoiLoi(await phatHanh({ ...duLieuHoaDon, period }), 409, ERROR_CODES.METER_PERIOD_MISSING);
    expect(MeterReadingModel.create).not.toHaveBeenCalled();
    expect(InvoiceModel.create).not.toHaveBeenCalled();
  });

  it('trả kết quả nghiệp vụ theo từng dòng bulk và vẫn ghi dòng hợp lệ', async () => {
    const { period, ...dong } = duLieuChiSo;
    const phanHoi = await request(app).post(`${duongDanChiSo}/bulk`).set('Authorization', token(chuNha)).send({
      period,
      readings: [{ ...dong, waterCurrent: 49 }, dong],
    });
    expect(phanHoi.status).toBe(200);
    expect(phanHoi.body.meta).toMatchObject({ total: 2, succeeded: 1, failed: 1 });
    expect(phanHoi.body.data).toMatchObject([
      { roomId: phong._id, success: false, error: { code: ERROR_CODES.METER_READING_INVALID } },
      { roomId: phong._id, success: true },
    ]);
    expect(MeterReadingModel.create).toHaveBeenCalledTimes(1);
  });

  it('trả 401 khi chưa đăng nhập và 403 khi Tenant gọi route Owner', async () => {
    mongDoiLoi(await request(app).post(duongDanChiSo).send(duLieuChiSo), 401, ERROR_CODES.AUTH_UNAUTHORIZED);
    mongDoiLoi(await request(app).get(duongDanHoaDon), 401, ERROR_CODES.AUTH_UNAUTHORIZED);
    mongDoiLoi(await ghi(duLieuChiSo, nguoiThue), 403, ERROR_CODES.AUTH_FORBIDDEN);
    mongDoiLoi(await phatHanh(duLieuHoaDon, nguoiThue), 403, ERROR_CODES.AUTH_FORBIDDEN);
    expect(RoomModel.findById).not.toHaveBeenCalled();
  });

  it('trả 403 khi Owner ghi, phát hành hoặc đọc ngoài phạm vi sở hữu', async () => {
    const maHoaDon = taoMa();
    hoaDon.push({ _id: maHoaDon, ownerId: chuNha._id });

    mongDoiLoi(await ghi(duLieuChiSo, chuNhaKhac), 403, ERROR_CODES.PROPERTY_FORBIDDEN);
    mongDoiLoi(await phatHanh(duLieuHoaDon, chuNhaKhac), 403, ERROR_CODES.PROPERTY_FORBIDDEN);
    const chiTiet = await request(app).get(`${duongDanHoaDon}/${maHoaDon}`).set('Authorization', token(chuNhaKhac));
    mongDoiLoi(chiTiet, 403, ERROR_CODES.AUTH_FORBIDDEN);
    expect(MeterReadingModel.create).not.toHaveBeenCalled();
    expect(InvoiceModel.create).not.toHaveBeenCalled();
  });

  it('lọc đồng thời kỳ và trạng thái trong phạm vi Owner trước khi phân trang', async () => {
    const hoaDonMau = {
      ownerId: chuNha._id, roomId: phong._id, tenantId: nguoiThue._id,
      period: '2026-01', status: 'UNPAID', dueDate: parseBusinessDate('2026-02-10'),
    };
    const maHoaDonKhop = taoMa();
    hoaDon.push(
      { ...hoaDonMau, _id: maHoaDonKhop },
      { ...hoaDonMau, _id: taoMa(), period: '2026-02' },
      { ...hoaDonMau, _id: taoMa(), status: 'PAID' },
      { ...hoaDonMau, _id: taoMa(), ownerId: chuNhaKhac._id, roomId: phongKhac._id },
    );
    const boLoc = { period: '2026-01', status: 'UNPAID' };
    const phanHoi = await request(app).get(duongDanHoaDon).query(boLoc).set('Authorization', token(chuNha));

    expect(phanHoi.status).toBe(200);
    expect(InvoiceModel.find).toHaveBeenCalledWith({ ...boLoc, ownerId: chuNha._id });
    expect(InvoiceModel.countDocuments).toHaveBeenCalledWith({ ...boLoc, ownerId: chuNha._id });
    expect(phanHoi.body.data.map((muc: BanGhi) => muc._id)).toEqual([maHoaDonKhop]);
    expect(phanHoi.body.meta).toMatchObject({ total: 1 });
  });
});
