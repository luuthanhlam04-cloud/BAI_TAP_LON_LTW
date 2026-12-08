import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { layChiTietHoaDon, lietKeHoaDon, taoHoaDonHangLoat, taoHoaDonMotPhong } from './invoice.service';
import type { BoLocHoaDon, DuLieuTaoHoaDon, DuLieuTaoHoaDonHangLoat, ThamSoMaHoaDon } from './invoice.validation';

// Trả hóa đơn mới sau khi service kiểm tra quyền và lưu snapshot.
export async function phatHanhHoaDon(yeuCau: Request, phanHoi: Response) {
  const duLieu = yeuCau.validated?.body as DuLieuTaoHoaDon;
  const hoaDon = await taoHoaDonMotPhong(yeuCau.user, duLieu);
  return sendSuccess(phanHoi, { status: 201, data: hoaDon });
}

// Dùng mã 200 cho lô đã xử lý và để từng kết quả thể hiện thành công hay thất bại.
export async function phatHanhHoaDonHangLoat(yeuCau: Request, phanHoi: Response) {
  const duLieu = yeuCau.validated?.body as DuLieuTaoHoaDonHangLoat;
  const requestId = randomUUID();
  const ketQua = await taoHoaDonHangLoat(yeuCau.user, duLieu, requestId);
  return sendSuccess(phanHoi, { ...ketQua, meta: { ...ketQua.meta, requestId } });
}

// Chỉ chuyển bộ lọc hợp lệ vào service. Phạm vi quyền luôn lấy từ JWT.
export async function danhSachHoaDon(yeuCau: Request, phanHoi: Response) {
  const boLoc = yeuCau.validated?.query as BoLocHoaDon;
  const ketQua = await lietKeHoaDon(yeuCau.user, boLoc);
  return sendSuccess(phanHoi, ketQua);
}

// Dùng chung cách trả chi tiết cho chủ nhà và người thuê sau khi kiểm tra quyền.
export async function chiTietHoaDon(yeuCau: Request, phanHoi: Response) {
  const { id: maHoaDon } = yeuCau.validated?.params as ThamSoMaHoaDon;
  const hoaDon = await layChiTietHoaDon(yeuCau.user, maHoaDon);
  return sendSuccess(phanHoi, { data: hoaDon });
}
