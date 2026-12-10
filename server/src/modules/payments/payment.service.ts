import mongoose from 'mongoose';
import { AppError } from '../../utils/AppError';
import { buildPaginationMeta } from '../../utils/apiResponse';
import { ERROR_CODES } from '../../utils/errorCodes';
import { isValidObjectId } from '../../utils/objectId';
import { PropertyModel } from '../properties/property.model';
import { RoomModel } from '../rooms/room.model';
import { UserModel } from '../users/user.model';
import { InvoiceModel } from '../invoices/invoice.model';
import { IPayment, PaymentModel } from './payment.model';
import { CreatePaymentInput, ListPaymentsQuery } from './payment.type';

interface MongoLikeError {
  code?: number;
  codeName?: string;
  keyPattern?: Record<string, unknown>;
  message?: string;
}

function getMongoError(err: unknown): MongoLikeError | null {
  if (err && typeof err === 'object') {
    return err as MongoLikeError;
  }
  return null;
}

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isStandaloneTransactionError(err: unknown): boolean {
  const mongoErr = getMongoError(err);
  if (!mongoErr) return false;
  return (
    mongoErr.code === 20 ||
    mongoErr.codeName === 'IllegalOperation' ||
    Boolean(
      mongoErr.message &&
        mongoErr.message.includes('Transaction numbers are only allowed on a replica set')
    )
  );
}

function serializePayment(doc: IPayment | Record<string, unknown>) {
  const plain =
    typeof (doc as IPayment).toObject === 'function'
      ? (doc as IPayment).toObject()
      : doc;

  return {
    id: String(plain._id),
    ...plain,
  };
}

/**
 * Workflow 6 — Ghi nhận thanh toán (Handbook V1.1.1 §8.6, §11.7, §15.8, §27, §34):
 * - Thực hiện trong MongoDB transaction:
 *   1. Kiểm tra Invoice tồn tại và thuộc Owner đang đăng nhập
 *   2. Kiểm tra Invoice đang UNPAID
 *   3. Nếu Client có gửi `amount`, bắt buộc khớp `Invoice.totalAmount`
 *   4. Tạo Payment (amount = Invoice.totalAmount)
 *   5. Cập nhật Invoice.status -> PAID nguyên tử
 */
export async function recordPayment(
  ownerId: string,
  invoiceId: string,
  input: CreatePaymentInput
) {
  const session = await mongoose.startSession();
  let createdPaymentId: mongoose.Types.ObjectId | null = null;

  try {
    await session.withTransaction(async () => {
      const txInvoice = await InvoiceModel.findById(invoiceId).session(session);
      if (!txInvoice) {
        throw new AppError(404, ERROR_CODES.INVOICE_NOT_FOUND, 'Invoice not found');
      }

      if (String(txInvoice.ownerId) !== ownerId) {
        throw new AppError(
          403,
          ERROR_CODES.AUTH_FORBIDDEN,
          'You do not have permission to record payment for this invoice'
        );
      }

      if (txInvoice.status !== 'UNPAID') {
        throw new AppError(
          409,
          ERROR_CODES.INVOICE_ALREADY_PAID,
          'Invoice has already been paid'
        );
      }

      if (input.amount !== undefined && input.amount !== txInvoice.totalAmount) {
        throw new AppError(
          400,
          ERROR_CODES.PAYMENT_AMOUNT_MISMATCH,
          'Payment amount must match invoice totalAmount'
        );
      }

      const existingPayment = await PaymentModel.findOne({ invoiceId: txInvoice._id })
        .select('_id')
        .session(session);

      if (existingPayment) {
        throw new AppError(
          409,
          ERROR_CODES.PAYMENT_ALREADY_EXISTS,
          'Payment already exists for this invoice'
        );
      }

      const [createdPayment] = await PaymentModel.create(
        [
          {
            invoiceId: txInvoice._id,
            ownerId: txInvoice.ownerId,
            amount: txInvoice.totalAmount,
            method: input.method,
            paidAt: new Date(),
            ...(input.note ? { note: input.note } : {}),
            recordedBy: new mongoose.Types.ObjectId(ownerId),
          },
        ],
        { session }
      );

      const updatedInvoice = await InvoiceModel.findOneAndUpdate(
        { _id: txInvoice._id, status: 'UNPAID' },
        { $set: { status: 'PAID' } },
        { returnDocument: 'after', session }
      );

      if (!updatedInvoice) {
        throw new AppError(
          409,
          ERROR_CODES.INVOICE_ALREADY_PAID,
          'Invoice status changed concurrently; payment aborted'
        );
      }

      createdPaymentId = createdPayment._id;
    });
  } catch (err) {
    const mongoErr = getMongoError(err);
    if (mongoErr?.code === 11000) {
      throw new AppError(
        409,
        ERROR_CODES.PAYMENT_ALREADY_EXISTS,
        'Payment already exists for this invoice'
      );
    }
    if (isStandaloneTransactionError(err)) {
      console.error(
        '[MongoDB] Transactions require MongoDB Atlas or a local Replica Set (Handbook §34).'
      );
    }
    throw err;
  } finally {
    await session.endSession();
  }

  const populatedPayment = await PaymentModel.findById(createdPaymentId)
    .populate({
      path: 'invoiceId',
      select: 'period totalAmount status dueDate roomId tenantId',
      populate: [
        { path: 'roomId', select: 'name propertyId', populate: { path: 'propertyId', select: 'name' } },
        { path: 'tenantId', select: 'fullName email phone' },
      ],
    })
    .populate('recordedBy', 'fullName email')
    .lean();

  if (!populatedPayment) {
    throw new AppError(500, ERROR_CODES.INTERNAL_ERROR, 'Failed to load created payment');
  }

  return serializePayment(populatedPayment);
}

/**
 * Danh sách Payment thuộc Owner đang đăng nhập (GET /api/v1/payments).
 */
export async function listOwnerPayments(ownerId: string, query: ListPaymentsQuery) {
  const filter: Record<string, unknown> = {
    ownerId: new mongoose.Types.ObjectId(ownerId),
  };

  if (query.method) {
    filter.method = query.method;
  }

  if (query.invoiceId) {
    filter.invoiceId = new mongoose.Types.ObjectId(query.invoiceId);
  }

  if (query.period) {
    const matchingInvoices = await InvoiceModel.find({
      ownerId: new mongoose.Types.ObjectId(ownerId),
      period: query.period,
    })
      .select('_id')
      .lean();

    const invoiceIds = matchingInvoices.map((inv) => inv._id);
    if (invoiceIds.length === 0) {
      return {
        items: [],
        meta: buildPaginationMeta(query.page, query.limit, 0),
      };
    }

    if (query.invoiceId) {
      const requestedId = query.invoiceId;
      const existsInPeriod = invoiceIds.some((id) => String(id) === requestedId);
      if (!existsInPeriod) {
        return {
          items: [],
          meta: buildPaginationMeta(query.page, query.limit, 0),
        };
      }
    } else {
      filter.invoiceId = { $in: invoiceIds };
    }
  }
  if (query.search && query.search.trim().length > 0) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    const ownerObjectId = new mongoose.Types.ObjectId(ownerId);

    const [ownerProperties, ownerTenantIds] = await Promise.all([
      PropertyModel.find({ ownerId: ownerObjectId }).select('_id').lean(),
      InvoiceModel.distinct('tenantId', { ownerId: ownerObjectId }),
    ]);

    const ownerPropertyIds = ownerProperties.map((p) => p._id);

    const [matchingRooms, matchingTenants, matchingInvoices] = await Promise.all([
      ownerPropertyIds.length > 0
        ? RoomModel.find({
            propertyId: { $in: ownerPropertyIds },
            name: regex,
          })
            .select('_id')
            .lean()
        : Promise.resolve([]),
      ownerTenantIds.length > 0
        ? UserModel.find({
            _id: { $in: ownerTenantIds },
            role: 'TENANT',
            $or: [{ fullName: regex }, { email: regex }, { phone: regex }],
          })
            .select('_id')
            .lean()
        : Promise.resolve([]),
      InvoiceModel.find({
        ownerId: ownerObjectId,
        $or: [{ period: regex }],
      })
        .select('_id')
        .lean(),
    ]);

    const matchingRoomIds = matchingRooms.map((r) => r._id);
    const matchingTenantIds = matchingTenants.map((t) => t._id);
    const matchingInvoiceIdsFromRooms =
      matchingRoomIds.length > 0
        ? (
            await InvoiceModel.find({
              ownerId: ownerObjectId,
              roomId: { $in: matchingRoomIds },
            })
              .select('_id')
              .lean()
          ).map((inv) => inv._id)
        : [];

    const matchingInvoiceIdsFromTenants =
      matchingTenantIds.length > 0
        ? (
            await InvoiceModel.find({
              ownerId: ownerObjectId,
              tenantId: { $in: matchingTenantIds },
            })
              .select('_id')
              .lean()
          ).map((inv) => inv._id)
        : [];

    const allMatchingInvoiceIds = Array.from(
      new Set([
        ...matchingInvoices.map((inv) => inv._id),
        ...matchingInvoiceIdsFromRooms,
        ...matchingInvoiceIdsFromTenants,
      ])
    );

    const searchOr: Record<string, unknown>[] = [
      { note: regex },
    ];

    if (allMatchingInvoiceIds.length > 0) {
      searchOr.push({ invoiceId: { $in: allMatchingInvoiceIds } });
    }

    const trimmedSearch = query.search.trim();
    if (isValidObjectId(trimmedSearch)) {
      searchOr.push({ _id: new mongoose.Types.ObjectId(trimmedSearch) });
    }

    filter.$or = searchOr;
  }



  const skip = (query.page - 1) * query.limit;

  const [payments, total] = await Promise.all([
    PaymentModel.find(filter)
      .sort({ paidAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .populate({
        path: 'invoiceId',
        select: 'period totalAmount status dueDate roomId tenantId',
        populate: [
          { path: 'roomId', select: 'name propertyId', populate: { path: 'propertyId', select: 'name' } },
          { path: 'tenantId', select: 'fullName email phone' },
        ],
      })
      .populate('recordedBy', 'fullName email')
      .lean(),
    PaymentModel.countDocuments(filter),
  ]);

  return {
    items: payments.map((p) => serializePayment(p)),
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

/**
 * Chi tiết một Payment thuộc Owner đang đăng nhập (GET /api/v1/payments/:id).
 */
export async function getOwnerPaymentById(ownerId: string, paymentId: string) {
  const payment = await PaymentModel.findById(paymentId)
    .populate({
      path: 'invoiceId',
      select: 'period totalAmount status dueDate issuedAt roomId tenantId contractId',
      populate: [
        { path: 'roomId', select: 'name propertyId', populate: { path: 'propertyId', select: 'name address' } },
        { path: 'tenantId', select: 'fullName email phone' },
      ],
    })
    .populate('recordedBy', 'fullName email')
    .lean();

  if (!payment) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Payment not found');
  }

  if (String(payment.ownerId) !== ownerId) {
    throw new AppError(
      403,
      ERROR_CODES.AUTH_FORBIDDEN,
      'You do not have permission to view this payment'
    );
  }

  return serializePayment(payment);
}
