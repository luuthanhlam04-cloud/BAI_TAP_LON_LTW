import type { ApiSuccessResponse, PaginationMeta } from '../types/api';
import type {
  BoLocHoaDon,
  ChiSoTheoKy,
  DuLieuGhiChiSoHangLoat,
  DuLieuPhatHanhHoaDon,
  DuLieuPhatHanhHoaDonHangLoat,
  HoaDonPhatHanh,
  Invoice,
  KetQuaDongGhiChiSo,
  KetQuaDongPhatHanhHoaDon,
  PhanHoiDanhSachHoaDon,
  PhanHoiHangLoat,
  PhongPhatHanhHoaDon,
} from '../types/billing';
import { apiClient } from './apiClient';
import { contractService } from './contractService';

const duongDanHoaDonChuNha = '/invoices';
const duongDanHoaDonNguoiThue = '/tenant/invoices';
const dinhDangNgayVietNam = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
});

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
  async layPhongPhatHanh(ky: string, signal: AbortSignal): Promise<PhongPhatHanhHoaDon[]> {
    const chiSoTheoHopDong = new Map<string, ChiSoTheoKy>();
    let tongTrangChiSo = 1;
    for (let page = 1; page <= tongTrangChiSo; page++) {
      const { data: phanHoi } = await apiClient.get<ApiSuccessResponse<ChiSoTheoKy[], PaginationMeta>>(
        '/meter-readings', { params: { period: ky, page, limit: 100 }, signal },
      );
      tongTrangChiSo = phanHoi.meta?.totalPages ?? 1;
      for (const chiSo of phanHoi.data) {
        if (chiSo.readingType === 'MONTHLY') chiSoTheoHopDong.set(chiSo.contractId, chiSo);
      }
    }

    const [nam, thang] = ky.split('-').map(Number);
    const ngayDau = `${ky}-01`;
    const ngayCuoi = `${ky}-${new Date(Date.UTC(nam, thang, 0)).getUTCDate()}`;
    const phongTheoMa = new Map<string, PhongPhatHanhHoaDon>();
    let tongTrangHopDong = 1;
    for (let page = 1; page <= tongTrangHopDong && chiSoTheoHopDong.size; page++) {
      signal.throwIfAborted();
      const { items, meta } = await contractService.getContracts({ page, limit: 100 });
      tongTrangHopDong = meta.totalPages;
      for (const hopDong of items) {
        const chiSo = chiSoTheoHopDong.get(hopDong._id);
        if (!chiSo) continue;
        chiSoTheoHopDong.delete(hopDong._id);

        if (dinhDangNgayVietNam.format(new Date(hopDong.startDate)) > ngayDau) continue;
        if (hopDong.status === 'ENDED' && (!hopDong.actualEndDate
          || dinhDangNgayVietNam.format(new Date(hopDong.actualEndDate)) < ngayCuoi)) continue;

        const phong = hopDong.roomId;
        const nguoiThue = hopDong.tenantId;
        phongTheoMa.set(chiSo.roomId, {
          roomId: chiSo.roomId,
          roomName: typeof phong === 'object' ? phong?.name ?? chiSo.roomId : chiSo.roomId,
          tenantName: typeof nguoiThue === 'object' ? nguoiThue?.fullName : undefined,
        });
      }
    }
    return [...phongTheoMa.values()].sort((a, b) => a.roomName.localeCompare(b.roomName, 'vi', { numeric: true }));
  },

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
