import { z } from 'zod';
import { contractService } from '../../../services/contractService';

export interface DuLieuDongNhap {
  roomId: string;
  electricityCurrent: string;
  waterCurrent: string;
}

export const luocDoKyGhi = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Kỳ ghi phải có định dạng YYYY-MM');

// Giữ trường bỏ trống khác với chỉ số 0 trước khi chuyển sang kiểu số.
function luocDoChiSo(tenChiSo: string) {
  return z.string().trim().min(1, `Nhập chỉ số ${tenChiSo} mới`).transform(Number).pipe(
    z.number(`Chỉ số ${tenChiSo} phải là số hữu hạn`).nonnegative(`Chỉ số ${tenChiSo} không được âm`),
  );
}

export const luocDoDongNhap = z.object({
  roomId: z.string().regex(/^[0-9a-f]{24}$/i, 'Chọn phòng cần ghi chỉ số'),
  electricityCurrent: luocDoChiSo('điện'),
  waterCurrent: luocDoChiSo('nước'),
});

// Kỳ mặc định theo lịch Việt Nam, kể cả khi trình duyệt ở múi giờ khác.
export function layKyHienTai() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit',
  }).format(new Date());
}

// Dùng hợp đồng ACTIVE và đọc hết các trang để lấy đủ phòng có thể ghi chỉ số.
export async function layPhongCoHopDong() {
  const danhSachPhong = new Map<string, string>();
  let tongTrang = 1;

  for (let trang = 1; trang <= tongTrang; trang += 1) {
    const { items: cacHopDong, meta: phanTrang } = await contractService.getContracts({
      status: 'ACTIVE', page: trang, limit: 100,
    });
    tongTrang = phanTrang.totalPages;

    for (const hopDong of cacHopDong) {
      const phong = hopDong.roomId;
      if (hopDong.status !== 'ACTIVE' || !phong) continue;
      if (typeof phong === 'string') {
        if (!danhSachPhong.has(phong)) danhSachPhong.set(phong, phong);
        continue;
      }

      const nhaTro = typeof phong.propertyId === 'object' ? phong.propertyId?.name : undefined;
      danhSachPhong.set(phong._id, nhaTro ? `${phong.name} · ${nhaTro}` : phong.name);
    }
  }

  return Array.from(danhSachPhong, ([value, label]) => ({ value, label }))
    .sort((phongDau, phongSau) => phongDau.label.localeCompare(phongSau.label, 'vi', { numeric: true }));
}
