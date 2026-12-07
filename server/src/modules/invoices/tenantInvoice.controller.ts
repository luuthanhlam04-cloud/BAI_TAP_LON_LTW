import { Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import { sendSuccess } from '../../utils/apiResponse';
import { ERROR_CODES } from '../../utils/errorCodes';
import * as tenantInvoiceService from './tenantInvoice.service';
import { ListTenantInvoicesQuery } from './tenantInvoice.validation';

function requireUserId(req: Request): string {
  if (!req.user?.sub) {
    throw new AppError(401, ERROR_CODES.AUTH_UNAUTHORIZED, 'Authentication required');
  }
  return req.user.sub;
}

export async function listTenantInvoicesController(req: Request, res: Response) {
  const tenantId = requireUserId(req);
  const query = req.validated?.query as ListTenantInvoicesQuery;

  const result = await tenantInvoiceService.listTenantInvoices(tenantId, query);

  return sendSuccess(res, {
    message: 'Tenant invoices fetched successfully',
    data: result.items,
    meta: result.meta,
  });
}

export async function getTenantInvoiceByIdController(req: Request, res: Response) {
  const tenantId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };

  const invoice = await tenantInvoiceService.getTenantInvoiceById(tenantId, id);

  return sendSuccess(res, {
    message: 'Tenant invoice fetched successfully',
    data: invoice,
  });
}
