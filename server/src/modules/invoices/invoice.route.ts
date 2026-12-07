import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { chiTietHoaDon, danhSachHoaDon, phatHanhHoaDon, phatHanhHoaDonHangLoat } from './invoice.controller';
import { luocDoBoLocHoaDon, luocDoMaHoaDon, luocDoTaoHoaDon, luocDoTaoHoaDonHangLoat } from './invoice.validation';

// Chủ nhà được phát hành và xem hóa đơn trong phạm vi sở hữu.
export const boDinhTuyenHoaDonChuNha = Router();
boDinhTuyenHoaDonChuNha.use(authenticate, authorize('OWNER'));
boDinhTuyenHoaDonChuNha.post('/generate', validate({ body: luocDoTaoHoaDon }), asyncHandler(phatHanhHoaDon));
boDinhTuyenHoaDonChuNha.post('/generate-bulk', validate({ body: luocDoTaoHoaDonHangLoat }), asyncHandler(phatHanhHoaDonHangLoat));
boDinhTuyenHoaDonChuNha.get('/', validate({ query: luocDoBoLocHoaDon }), asyncHandler(danhSachHoaDon));
boDinhTuyenHoaDonChuNha.get('/:id', validate({ params: luocDoMaHoaDon }), asyncHandler(chiTietHoaDon));

// Người thuê chỉ có hai đường dẫn đọc hóa đơn của mình.
export const boDinhTuyenHoaDonNguoiThue = Router();
boDinhTuyenHoaDonNguoiThue.use(authenticate, authorize('TENANT'));
boDinhTuyenHoaDonNguoiThue.get('/', validate({ query: luocDoBoLocHoaDon }), asyncHandler(danhSachHoaDon));
boDinhTuyenHoaDonNguoiThue.get('/:id', validate({ params: luocDoMaHoaDon }), asyncHandler(chiTietHoaDon));
