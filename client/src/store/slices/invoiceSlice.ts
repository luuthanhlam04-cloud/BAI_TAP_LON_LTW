import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { invoiceService } from '../../services/invoiceService';
import type { PaginationMeta } from '../../types/api';
import type { BoLocHoaDon, Invoice } from '../../types/billing';
import { getApiErrorMessage } from '../../utils/format';

type TrangThaiTai = 'idle' | 'loading' | 'succeeded' | 'failed';

interface TrangThaiYeuCau {
  trangThai: TrangThaiTai;
  loi: string | null;
  maYeuCau: string | null;
}

export interface TrangThaiHoaDonChuNha {
  danhSach: Invoice[];
  phanTrang: PaginationMeta | null;
  hoaDonDangXem: Invoice | null;
  taiDanhSach: TrangThaiYeuCau;
  taiChiTiet: TrangThaiYeuCau;
}

const trangThaiBanDau: TrangThaiHoaDonChuNha = {
  danhSach: [],
  phanTrang: null,
  hoaDonDangXem: null,
  taiDanhSach: { trangThai: 'idle', loi: null, maYeuCau: null },
  taiChiTiet: { trangThai: 'idle', loi: null, maYeuCau: null },
};

// Đọc danh sách chủ nhà và giữ thông báo lỗi theo quy ước chung của dự án.
export const taiDanhSachHoaDonChuNha = createAsyncThunk(
  'invoices/taiDanhSachChuNha',
  async (boLoc: BoLocHoaDon, { rejectWithValue: traLoi }) => {
    try {
      return await invoiceService.layDanhSachChuNha(boLoc);
    } catch (loi) {
      return traLoi(getApiErrorMessage(loi, 'Không thể tải danh sách hóa đơn'));
    }
  },
);

// Giữ trạng thái tải chi tiết riêng để việc mở hóa đơn không làm đổi trạng thái của bảng.
export const taiChiTietHoaDonChuNha = createAsyncThunk(
  'invoices/taiChiTietChuNha',
  async (maHoaDon: string, { rejectWithValue: traLoi }) => {
    try {
      return await invoiceService.layChiTietChuNha(maHoaDon);
    } catch (loi) {
      return traLoi(getApiErrorMessage(loi, 'Không thể tải chi tiết hóa đơn'));
    }
  },
);

const invoiceSlice = createSlice({
  name: 'invoices',
  initialState: trangThaiBanDau,
  reducers: {
    // Xóa dữ liệu hóa đơn khi ứng dụng đổi phiên đăng nhập.
    datLaiHoaDon: () => trangThaiBanDau,
  },
  extraReducers: (dungReducer) => {
    // Chỉ tiếp nhận phản hồi mới nhất để bộ lọc và hóa đơn đang xem không bị ghi đè.
    dungReducer
      .addCase(taiDanhSachHoaDonChuNha.pending, (trangThai, hanhDong) => {
        trangThai.taiDanhSach = { trangThai: 'loading', loi: null, maYeuCau: hanhDong.meta.requestId };
      })
      .addCase(taiDanhSachHoaDonChuNha.fulfilled, (trangThai, hanhDong) => {
        if (trangThai.taiDanhSach.maYeuCau !== hanhDong.meta.requestId) return;
        trangThai.danhSach = hanhDong.payload.data;
        trangThai.phanTrang = hanhDong.payload.meta;
        trangThai.taiDanhSach = { trangThai: 'succeeded', loi: null, maYeuCau: null };
      })
      .addCase(taiDanhSachHoaDonChuNha.rejected, (trangThai, hanhDong) => {
        if (trangThai.taiDanhSach.maYeuCau !== hanhDong.meta.requestId) return;
        const thongBao = typeof hanhDong.payload === 'string' ? hanhDong.payload : 'Không thể tải danh sách hóa đơn';
        trangThai.taiDanhSach = { trangThai: 'failed', loi: thongBao, maYeuCau: null };
      })
      .addCase(taiChiTietHoaDonChuNha.pending, (trangThai, hanhDong) => {
        trangThai.hoaDonDangXem = null;
        trangThai.taiChiTiet = { trangThai: 'loading', loi: null, maYeuCau: hanhDong.meta.requestId };
      })
      .addCase(taiChiTietHoaDonChuNha.fulfilled, (trangThai, hanhDong) => {
        if (trangThai.taiChiTiet.maYeuCau !== hanhDong.meta.requestId) return;
        trangThai.hoaDonDangXem = hanhDong.payload;
        trangThai.taiChiTiet = { trangThai: 'succeeded', loi: null, maYeuCau: null };
      })
      .addCase(taiChiTietHoaDonChuNha.rejected, (trangThai, hanhDong) => {
        if (trangThai.taiChiTiet.maYeuCau !== hanhDong.meta.requestId) return;
        const thongBao = typeof hanhDong.payload === 'string' ? hanhDong.payload : 'Không thể tải chi tiết hóa đơn';
        trangThai.taiChiTiet = { trangThai: 'failed', loi: thongBao, maYeuCau: null };
      });
  },
});

export const { datLaiHoaDon } = invoiceSlice.actions;
export default invoiceSlice.reducer;
