import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { ghiChiSoHangLoat } from './meter.controller';

export const boDinhTuyenChiSo = Router();

// Xác thực và kiểm tra quyền chủ nhà trước khi xử lý yêu cầu ghi hàng loạt.
boDinhTuyenChiSo.post('/bulk', authenticate, authorize('OWNER'), asyncHandler(ghiChiSoHangLoat));
