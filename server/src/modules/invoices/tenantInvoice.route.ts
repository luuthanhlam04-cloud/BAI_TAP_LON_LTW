import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  getTenantInvoiceByIdController,
  listTenantInvoicesController,
} from './tenantInvoice.controller';
import {
  listTenantInvoicesQuerySchema,
  tenantInvoiceIdParamSchema,
} from './tenantInvoice.validation';

/**
 * Tenant Invoice routes mounted at `/api/v1/tenant/invoices` (Handbook §15.7)
 */
export const tenantInvoiceRouter = Router();

tenantInvoiceRouter.use(authenticate, authorize('TENANT'));

tenantInvoiceRouter.get(
  '/',
  validate({ query: listTenantInvoicesQuerySchema }),
  asyncHandler(listTenantInvoicesController)
);

tenantInvoiceRouter.get(
  '/:id',
  validate({ params: tenantInvoiceIdParamSchema }),
  asyncHandler(getTenantInvoiceByIdController)
);
