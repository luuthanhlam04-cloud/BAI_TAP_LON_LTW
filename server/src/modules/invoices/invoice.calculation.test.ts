import { describe, expect, it } from 'vitest';
import { tinhTienHoaDon } from './invoice.calculation';

const giaHopDong = { rentPrice: 0, electricityUnitPrice: 1_000, waterUnitPrice: 1_000, serviceFee: 0 };
const chiSoGoc = { electricityPrevious: 100, electricityCurrent: 100, waterPrevious: 20, waterCurrent: 20 };

describe('Tính tiền hóa đơn theo quy tắc half-up', () => {
  it.each([
    { dienMoi: 100.00349, nuocMoi: 20.00349, mucTieuThu: 0.00349, thanhTien: 3 },
    { dienMoi: 100.0035, nuocMoi: 20.0035, mucTieuThu: 0.0035, thanhTien: 4 },
    { dienMoi: 100.00351, nuocMoi: 20.00351, mucTieuThu: 0.00351, thanhTien: 4 },
  ])('làm tròn mỗi khoản thành $thanhTien đ khi mức tiêu thụ là $mucTieuThu', ({
    dienMoi, nuocMoi, mucTieuThu, thanhTien,
  }) => {
    const hoaDon = tinhTienHoaDon(giaHopDong, {
      ...chiSoGoc,
      electricityCurrent: dienMoi,
      waterCurrent: nuocMoi,
    });

    expect(hoaDon.electricity).toEqual({
      previous: 100, current: dienMoi, usage: mucTieuThu, unitPrice: 1_000, amount: thanhTien,
    });
    expect(hoaDon.water).toEqual({
      previous: 20, current: nuocMoi, usage: mucTieuThu, unitPrice: 1_000, amount: thanhTien,
    });
  });

  it('dùng chỉ số đã lưu và cộng các khoản sau khi làm tròn riêng', () => {
    const hoaDon = tinhTienHoaDon(
      { rentPrice: 1_000_000, electricityUnitPrice: 3_500, waterUnitPrice: 3_500, serviceFee: 50_000 },
      { electricityPrevious: 100, electricityCurrent: 100.001, waterPrevious: 20.005, waterCurrent: 20.006 },
    );

    expect(hoaDon.electricity.amount).toBe(4);
    expect(hoaDon.water).toMatchObject({ previous: 20.005, current: 20.006, usage: 0.001, amount: 4 });
    expect(hoaDon.totalAmount).toBe(1_050_008);
    expect(hoaDon.totalAmount).toBe(hoaDon.rentAmount + hoaDon.electricity.amount + hoaDon.water.amount + hoaDon.serviceFee);
  });

  it('giữ mức sử dụng bằng 0 và từ chối chỉ số giảm', () => {
    expect(tinhTienHoaDon(giaHopDong, chiSoGoc).totalAmount).toBe(0);
    expect(() => tinhTienHoaDon(giaHopDong, { ...chiSoGoc, waterCurrent: 19 }))
      .toThrow('Chỉ số nước mới không được thấp hơn chỉ số kỳ trước');
  });

  it('chấp nhận tổng đúng bằng số nguyên an toàn lớn nhất', () => {
    const hoaDon = tinhTienHoaDon(
      { ...giaHopDong, electricityUnitPrice: Number.MAX_SAFE_INTEGER },
      { ...chiSoGoc, electricityCurrent: 101 },
    );

    expect(hoaDon.totalAmount).toBe(Number.MAX_SAFE_INTEGER);
  });

  it('từ chối khoản điện vượt giới hạn sau khi làm tròn half-up', () => {
    // Đơn giá này nhân 1,5 cho đúng MAX_SAFE_INTEGER + 0,5 trước khi làm tròn.
    expect(() => tinhTienHoaDon(
      { ...giaHopDong, electricityUnitPrice: 6_004_799_503_160_661 },
      { ...chiSoGoc, electricityCurrent: 101.5 },
    )).toThrow('Tiền điện vượt phạm vi số nguyên an toàn');
  });

  it('từ chối tổng vượt giới hạn dù từng khoản đều an toàn', () => {
    expect(() => tinhTienHoaDon(
      { ...giaHopDong, rentPrice: 1, electricityUnitPrice: Number.MAX_SAFE_INTEGER },
      { ...chiSoGoc, electricityCurrent: 101 },
    )).toThrow('Tổng tiền hóa đơn vượt phạm vi số nguyên an toàn');
  });
});
