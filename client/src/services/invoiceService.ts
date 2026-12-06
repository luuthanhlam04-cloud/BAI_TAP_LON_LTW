import type { ApiSuccessResponse } from '../types/api';
import type {
  BoLocHoaDon,
  DuLieuGhiChiSoHangLoat,
  DuLieuPhatHanhHoaDon,
  DuLieuPhatHanhHoaDonHangLoat,
  HoaDonPhatHanh,
  Invoice,
  KetQuaDongGhiChiSo,
  KetQuaDongPhatHanhHoaDon,
  PhanHoiDanhSachHoaDon,
  PhanHoiHangLoat,
} from '../types/billing';
import { apiClient } from './apiClient';

const duongDanHoaDonChuNha = '/invoices';
const duongDanHoaDonNguoiThue = '/tenant/invoices';

// Dùng cùng cấu trúc phân trang cho hai router hóa đơn.
async function layDanhSach(duongDan: string, boLoc: BoLocHoaDon) {
  const phanHoi = await apiClient.get<PhanHoiDanhSachHoaDon>(duongDan, { params: boLoc });
  return phanHoi.data;
}

// Trả snapshot và cờ quá hạn do Backend cung cấp.
async function layChiTiet(duongDan: string, maHoaDon: string) {
  const phanHoi = await apiClient.get<ApiSuccessResponse<Invoice>>(`${duongDan}/${encodeURIComponent(maHoaDon)}`);
  return phanHoi.data.data;
}

export const meterService = {
  // Luồng ghi một phòng cũng gửi qua endpoint bulk với một dòng.
  async ghiChiSoHangLoat(duLieu: DuLieuGhiChiSoHangLoat) {
    const phanHoi = await apiClient.post<PhanHoiHangLoat<KetQuaDongGhiChiSo>>('/meter-readings/bulk', duLieu);
    return phanHoi.data;
  },
};

export const invoiceService = {
  // Chỉ gửi phòng, kỳ và hạn thanh toán. Backend tính và lưu toàn bộ số tiền.
  async phatHanhHoaDon(duLieu: DuLieuPhatHanhHoaDon) {
    const phanHoi = await apiClient.post<ApiSuccessResponse<HoaDonPhatHanh>>(`${duongDanHoaDonChuNha}/generate`, duLieu);
    return phanHoi.data.data;
  },

  // Giữ nguyên kết quả từng dòng và thống kê của lô, kể cả lô thành công một phần.
  async phatHanhHoaDonHangLoat(duLieu: DuLieuPhatHanhHoaDonHangLoat) {
    const phanHoi = await apiClient.post<PhanHoiHangLoat<KetQuaDongPhatHanhHoaDon>>(
      `${duongDanHoaDonChuNha}/generate-bulk`,
      duLieu,
    );
    return phanHoi.data;
  },

  // Các trang chủ nhà và người thuê gọi đúng router theo vai trò.
  layDanhSachChuNha: (boLoc: BoLocHoaDon = {}) => layDanhSach(duongDanHoaDonChuNha, boLoc),
  layChiTietChuNha: (maHoaDon: string) => layChiTiet(duongDanHoaDonChuNha, maHoaDon),
  layDanhSachNguoiThue: (boLoc: BoLocHoaDon = {}) => layDanhSach(duongDanHoaDonNguoiThue, boLoc),
  layChiTietNguoiThue: (maHoaDon: string) => layChiTiet(duongDanHoaDonNguoiThue, maHoaDon),
};
