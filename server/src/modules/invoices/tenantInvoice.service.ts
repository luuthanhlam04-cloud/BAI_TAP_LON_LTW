import mongoose from 'mongoose';
import { AppError } from '../../utils/AppError';
import { buildPaginationMeta } from '../../utils/apiResponse';
import { ERROR_CODES } from '../../utils/errorCodes';
import { ContractModel } from '../contracts/contract.model';
import { PaymentModel } from '../payments/payment.model';
import { PropertyModel } from '../properties/property.model';
import { RoomModel } from '../rooms/room.model';
import { UserModel } from '../users/user.model';
import { IInvoice, InvoiceModel, InvoiceStatus } from './invoice.model';
import { ListTenantInvoicesQuery } from './tenantInvoice.validation';

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

/**
 * Tính trạng thái quá hạn động theo Handbook V1.1.1 §8.5 & §35.3:
 * - Chỉ quá hạn khi `status === 'UNPAID'` và `dueDate < currentDate` (theo lịch Asia/Ho_Chi_Minh).
 * - Không lưu trạng thái `OVERDUE` riêng trong Database.
 */
export function isInvoiceOverdue(
  status: InvoiceStatus,
  dueDate: Date | string,
  now: Date = new Date()
): boolean {
  if (status !== 'UNPAID') {
    return false;
  }
  const due = typeof dueDate === 'string' ? new Date(dueDate) : dueDate;
  if (Number.isNaN(due.getTime())) {
    return false;
  }

  const dueVn = new Date(due.getTime() + VN_OFFSET_MS);
  const nowVn = new Date(now.getTime() + VN_OFFSET_MS);

  const dueDayUtc = Date.UTC(
    dueVn.getUTCFullYear(),
    dueVn.getUTCMonth(),
    dueVn.getUTCDate()
  );
  const nowDayUtc = Date.UTC(
    nowVn.getUTCFullYear(),
    nowVn.getUTCMonth(),
    nowVn.getUTCDate()
  );

  return dueDayUtc < nowDayUtc;
}

function serializeTenantInvoice(
  doc: IInvoice | Record<string, unknown>,
  payment?: Record<string, unknown> | null
) {
  const plain =
    typeof (doc as IInvoice).toObject === 'function'
      ? (doc as IInvoice).toObject()
      : doc;

  const result: Record<string, unknown> = {
    id: String(plain._id),
    ...plain,
    isOverdue: isInvoiceOverdue(
      plain.status as InvoiceStatus,
      plain.dueDate as Date | string
    ),
  };

  if (payment !== undefined) {
    result.payment = payment
      ? {
          id: String(payment._id),
          amount: payment.amount,
          method: payment.method,
          paidAt: payment.paidAt,
          ...(payment.note ? { note: payment.note } : {}),
        }
      : null;
  }

  return result;
}

/**
 * Danh sách hóa đơn của Tenant đang đăng nhập (GET /api/v1/tenant/invoices).
 * - Luôn lọc theo `tenantId` từ JWT.
 * - Giữ quyền xem lịch sử ngay cả khi Contract đã ENDED (Handbook §8.7).
 */
export async function listTenantInvoices(
  tenantId: string,
  query: ListTenantInvoicesQuery
) {
  const filter: Record<string, unknown> = {
    tenantId: new mongoose.Types.ObjectId(tenantId),
  };

  if (query.status) {
    filter.status = query.status;
  }

  if (query.period) {
    filter.period = query.period;
  }

  const skip = (query.page - 1) * query.limit;

  const [invoices, total] = await Promise.all([
    InvoiceModel.find(filter)
      .sort({ period: -1, issuedAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .populate({
        path: 'roomId',
        select: 'name propertyId',
        populate: { path: 'propertyId', select: 'name address' },
      })
      .populate('contractId', 'status startDate actualEndDate')
      .populate('ownerId', 'fullName phone')
      .lean(),
    InvoiceModel.countDocuments(filter),
  ]);

  return {
    items: invoices.map((inv) => serializeTenantInvoice(inv)),
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

/**
 * Chi tiết hóa đơn của Tenant đang đăng nhập (GET /api/v1/tenant/invoices/:id).
 * - Nếu hóa đơn không tồn tại -> 404 INVOICE_NOT_FOUND.
 * - Nếu hóa đơn thuộc Tenant khác -> 403 AUTH_FORBIDDEN (Handbook §7.2 & §33).
 */
export async function getTenantInvoiceById(tenantId: string, invoiceId: string) {
  const invoice = await InvoiceModel.findById(invoiceId)
    .populate({
      path: 'roomId',
      select: 'name area propertyId',
      populate: { path: 'propertyId', select: 'name address' },
    })
    .populate('contractId', 'status startDate expectedEndDate actualEndDate')
    .populate('ownerId', 'fullName email phone')
    .lean();

  if (!invoice) {
    throw new AppError(404, ERROR_CODES.INVOICE_NOT_FOUND, 'Invoice not found');
  }

  if (String(invoice.tenantId) !== tenantId) {
    throw new AppError(
      403,
      ERROR_CODES.AUTH_FORBIDDEN,
      'You do not have permission to view this invoice'
    );
  }

  let payment: Record<string, unknown> | null = null;
  if (invoice.status === 'PAID') {
    payment = (await PaymentModel.findOne({ invoiceId: invoice._id })
      .select('_id amount method paidAt note')
      .lean()) as Record<string, unknown> | null;
  }

  return serializeTenantInvoice(invoice, payment);
}
