import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  getPaymentByIdController,
  listPaymentsController,
  recordPaymentController,
} from './payment.controller';
import {
  createPaymentBodySchema,
  invoiceIdParamSchema,
  listPaymentsQuerySchema,
  paymentIdParamSchema,
} from './payment.validation';

/**
 * Owner Payment history routes mounted at `/api/v1/payments` (Handbook §15.8)
 */
export const paymentRouter = Router();

paymentRouter.use(authenticate, authorize('OWNER'));

paymentRouter.get(
  '/',
  validate({ query: listPaymentsQuerySchema }),
  asyncHandler(listPaymentsController)
);

paymentRouter.get(
  '/:id',
  validate({ params: paymentIdParamSchema }),
  asyncHandler(getPaymentByIdController)
);

/**
 * Invoice payment recording route mounted at `/api/v1/invoices` (Handbook §15.8)
 */
export const invoicePaymentRouter = Router();

invoicePaymentRouter.post(
  '/:invoiceId/payments',
  authenticate,
  authorize('OWNER'),
  validate({ params: invoiceIdParamSchema, body: createPaymentBodySchema }),
  asyncHandler(recordPaymentController)
);
