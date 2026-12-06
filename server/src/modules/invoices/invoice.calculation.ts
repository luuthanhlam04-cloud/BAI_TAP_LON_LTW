import { z } from 'zod';

const soTienDong = z.number('Tiền và đơn giá phải là số hữu hạn')
  .int('Tiền và đơn giá phải là số nguyên trong phạm vi an toàn')
  .nonnegative('Tiền và đơn giá không được âm');

const chiSoCongTo = z.number('Chỉ số công tơ phải là số hữu hạn')
  .nonnegative('Chỉ số công tơ không được âm');

const luocDoGiaHopDong = z.object({
  rentPrice: soTienDong,
  electricityUnitPrice: soTienDong,
  waterUnitPrice: soTienDong,
  serviceFee: soTienDong,
});

const luocDoChiSo = z.object({
  electricityPrevious: chiSoCongTo,
  electricityCurrent: chiSoCongTo,
  waterPrevious: chiSoCongTo,
  waterCurrent: chiSoCongTo,
});

// Tách phần thập phân để sai số dấu phẩy động không tạo ra phần lẻ VND giả.
function tachSoThapPhan(giaTri: number) {
  const [phanDinhTri, soMu = '0'] = String(giaTri).split('e');
  const [phanNguyen, phanLe = ''] = phanDinhTri.split('.');
  return { heSo: BigInt(phanNguyen + phanLe), bacMu: Number(soMu) - phanLe.length };
}

// Tính tiền theo phần chênh lệch chỉ số và chỉ chấp nhận kết quả VND nguyên.
function tinhKhoanTieuThu(chiSoTruoc: number, chiSoMoi: number, donGia: number, loai: 'điện' | 'nước') {
  if (chiSoMoi < chiSoTruoc) {
    throw new RangeError(`Chỉ số ${loai} mới không được thấp hơn chỉ số kỳ trước`);
  }

  const truoc = tachSoThapPhan(chiSoTruoc);
  const sau = tachSoThapPhan(chiSoMoi);
  const bacMuChung = Math.min(0, truoc.bacMu, sau.bacMu);
  const chenhLech = sau.heSo * 10n ** BigInt(sau.bacMu - bacMuChung)
    - truoc.heSo * 10n ** BigInt(truoc.bacMu - bacMuChung);
  const mauSo = 10n ** BigInt(-bacMuChung);
  const tienTheoTyLe = chenhLech * BigInt(donGia);

  if (tienTheoTyLe % mauSo !== 0n) {
    throw new RangeError(`Tiền ${loai} phải là số nguyên VND`);
  }

  const thanhTien = Number(tienTheoTyLe / mauSo);
  if (!Number.isSafeInteger(thanhTien)) {
    throw new RangeError(`Tiền ${loai} vượt phạm vi số nguyên an toàn`);
  }

  return {
    previous: chiSoTruoc,
    current: chiSoMoi,
    usage: Number(`${chenhLech}e${bacMuChung}`),
    unitPrice: donGia,
    amount: thanhTien,
  };
}

// Ghép giá hợp đồng và chỉ số đã ghi thành snapshot dùng khi phát hành hóa đơn.
export function tinhTienHoaDon(
  giaHopDong: z.input<typeof luocDoGiaHopDong>,
  chiSo: z.input<typeof luocDoChiSo>,
) {
  const gia = luocDoGiaHopDong.parse(giaHopDong);
  const chiSoDaGhi = luocDoChiSo.parse(chiSo);
  const tienDien = tinhKhoanTieuThu(chiSoDaGhi.electricityPrevious, chiSoDaGhi.electricityCurrent, gia.electricityUnitPrice, 'điện');
  const tienNuoc = tinhKhoanTieuThu(chiSoDaGhi.waterPrevious, chiSoDaGhi.waterCurrent, gia.waterUnitPrice, 'nước');
  const tongTien = gia.rentPrice + tienDien.amount + tienNuoc.amount + gia.serviceFee;

  if (!Number.isSafeInteger(tongTien)) {
    throw new RangeError('Tổng tiền hóa đơn vượt phạm vi số nguyên an toàn');
  }

  return {
    rentAmount: gia.rentPrice,
    electricity: tienDien,
    water: tienNuoc,
    serviceFee: gia.serviceFee,
    totalAmount: tongTien,
  };
}
