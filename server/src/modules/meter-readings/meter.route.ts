import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { ghiChiSoHangLoat } from './meter.controller';
import { luocDoTaoNhieuChiSoCongTo } from './meter.validation';

export const boDinhTuyenChiSo = Router();

// Xác thực và kiểm tra quyền chủ nhà trước khi xử lý yêu cầu ghi hàng loạt.
boDinhTuyenChiSo.post(
  '/bulk',
  authenticate,
  authorize('OWNER'),
  validate({ body: luocDoTaoNhieuChiSoCongTo }),
  asyncHandler(ghiChiSoHangLoat),
);
