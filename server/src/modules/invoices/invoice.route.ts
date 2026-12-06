import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { chiTietHoaDon, danhSachHoaDon, phatHanhHoaDon, phatHanhHoaDonHangLoat } from './invoice.controller';

// Chủ nhà được phát hành và xem hóa đơn trong phạm vi sở hữu.
export const boDinhTuyenHoaDonChuNha = Router();
boDinhTuyenHoaDonChuNha.use(authenticate, authorize('OWNER'));
boDinhTuyenHoaDonChuNha.post('/generate', asyncHandler(phatHanhHoaDon));
boDinhTuyenHoaDonChuNha.post('/generate-bulk', asyncHandler(phatHanhHoaDonHangLoat));
boDinhTuyenHoaDonChuNha.get('/', asyncHandler(danhSachHoaDon));
boDinhTuyenHoaDonChuNha.get('/:id', asyncHandler(chiTietHoaDon));

// Người thuê chỉ có hai đường dẫn đọc hóa đơn của mình.
export const boDinhTuyenHoaDonNguoiThue = Router();
boDinhTuyenHoaDonNguoiThue.use(authenticate, authorize('TENANT'));
boDinhTuyenHoaDonNguoiThue.get('/', asyncHandler(danhSachHoaDon));
boDinhTuyenHoaDonNguoiThue.get('/:id', asyncHandler(chiTietHoaDon));
