import type { ApiErrorResponse, ApiSuccessResponse, PaginationMeta } from './api';

export interface MeterReading {
  _id: string;
  roomId: string;
  contractId: string;
  readingType: 'BASELINE' | 'MONTHLY';
  period: string;
  electricityPrevious: number;
  electricityCurrent: number;
  waterPrevious: number;
  waterCurrent: number;
  recordedBy: string;
  recordedAt: string;
  createdAt: string;
  updatedAt: string;
}

export type TrangThaiHoaDon = 'UNPAID' | 'PAID';

export interface KhoanTieuThu {
  previous: number;
  current: number;
  usage: number;
  unitPrice: number;
  amount: number;
}

export interface HoaDonPhatHanh {
  _id: string;
  roomId: string;
  contractId: string;
  tenantId: string;
  ownerId: string;
  period: string;
  dueDate: string;
  rentAmount: number;
  electricity: KhoanTieuThu;
  water: KhoanTieuThu;
  serviceFee: number;
  totalAmount: number;
  status: TrangThaiHoaDon;
  issuedAt: string;
  createdAt: string;
  updatedAt: string;
}

// Backend chỉ bổ sung cờ quá hạn vào kết quả đọc danh sách hoặc chi tiết.
export interface Invoice extends HoaDonPhatHanh {
  isOverdue: boolean;
  room?: { name: string } | null;
  tenant?: { fullName: string; phone?: string } | null;
}

export interface DongGhiChiSo {
  roomId: string;
  electricityCurrent: number;
  waterCurrent: number;
}

export interface DuLieuGhiChiSoHangLoat {
  period: string;
  readings: DongGhiChiSo[];
}

export interface DuLieuPhatHanhHoaDon {
  roomId: string;
  period: string;
  dueDate: string;
}

export interface DuLieuPhatHanhHoaDonHangLoat extends Omit<DuLieuPhatHanhHoaDon, 'roomId'> {
  roomIds: string[];
}

export interface BoLocHoaDon {
  page?: number;
  limit?: number;
  period?: string;
  status?: TrangThaiHoaDon;
}

export interface ThongKeHangLoat {
  total: number;
  succeeded: number;
  failed: number;
  requestId?: string;
}

export type ChiSoTheoKy = Omit<MeterReading, 'recordedBy' | 'createdAt' | 'updatedAt'>;

export interface PhongPhatHanhHoaDon {
  roomId: string;
  roomName: string;
  tenantName?: string;
}

interface DongThatBai {
  roomId: string | null;
  success: false;
  error: ApiErrorResponse['error'];
}

export type KetQuaDongGhiChiSo =
  | { roomId: string; success: true; readingId: string }
  | DongThatBai;

export type KetQuaDongPhatHanhHoaDon =
  | { roomId: string; success: true; invoiceId: string }
  | DongThatBai;

export type PhanHoiHangLoat<Dong> = ApiSuccessResponse<Dong[], ThongKeHangLoat> & {
  meta: ThongKeHangLoat;
};

export type PhanHoiDanhSachHoaDon = ApiSuccessResponse<Invoice[], PaginationMeta> & {
  meta: PaginationMeta;
};
