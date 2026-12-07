import { Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import { sendSuccess } from '../../utils/apiResponse';
import { ERROR_CODES } from '../../utils/errorCodes';
import * as paymentService from './payment.service';
import { CreatePaymentInput, ListPaymentsQuery } from './payment.type';

function requireUserId(req: Request): string {
  if (!req.user?.sub) {
    throw new AppError(401, ERROR_CODES.AUTH_UNAUTHORIZED, 'Authentication required');
  }
  return req.user.sub;
}

export async function recordPaymentController(req: Request, res: Response) {
  const ownerId = requireUserId(req);
  const { invoiceId } = req.validated?.params as { invoiceId: string };
  const input = req.validated?.body as CreatePaymentInput;

  const payment = await paymentService.recordPayment(ownerId, invoiceId, input);

  return sendSuccess(res, {
    status: 201,
    message: 'Payment recorded successfully',
    data: payment,
  });
}

export async function listPaymentsController(req: Request, res: Response) {
  const ownerId = requireUserId(req);
  const query = req.validated?.query as ListPaymentsQuery;

  const result = await paymentService.listOwnerPayments(ownerId, query);

  return sendSuccess(res, {
    message: 'Payments fetched successfully',
    data: result.items,
    meta: result.meta,
  });
}

export async function getPaymentByIdController(req: Request, res: Response) {
  const ownerId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };

  const payment = await paymentService.getOwnerPaymentById(ownerId, id);

  return sendSuccess(res, {
    message: 'Payment fetched successfully',
    data: payment,
  });
}
