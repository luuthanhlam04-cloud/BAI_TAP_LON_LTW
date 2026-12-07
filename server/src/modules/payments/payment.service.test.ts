import { describe, it, expect, vi, beforeEach } from 'vitest';
import mongoose from 'mongoose';
import { AppError } from '../../utils/AppError';
import { ERROR_CODES } from '../../utils/errorCodes';
import { InvoiceModel } from '../invoices/invoice.model';
import { PaymentModel } from './payment.model';
import { getOwnerPaymentById, recordPayment } from './payment.service';

const OWNER_ID = '507f1f77bcf86cd799439011';
const OTHER_OWNER_ID = '507f1f77bcf86cd799439099';
const INVOICE_ID = '507f1f77bcf86cd799439012';
const PAYMENT_ID = '507f1f77bcf86cd799439013';

function mockSession() {
  const session = {
    withTransaction: vi.fn(async (fn: () => Promise<void>) => fn()),
    endSession: vi.fn(async () => undefined),
  };
  vi.spyOn(mongoose, 'startSession').mockResolvedValue(session as never);
  return session;
}

describe('Payment Service (Handbook §8.6, §15.8, §27, §50.5)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('records payment and marks invoice PAID inside transaction', async () => {
    mockSession();

    const invoiceDoc = {
      _id: new mongoose.Types.ObjectId(INVOICE_ID),
      ownerId: new mongoose.Types.ObjectId(OWNER_ID),
      totalAmount: 3485000,
      status: 'UNPAID',
    };

    vi.spyOn(InvoiceModel, 'findById').mockReturnValue({
      session: vi.fn().mockResolvedValue(invoiceDoc),
    } as never);

    vi.spyOn(PaymentModel, 'findOne').mockReturnValue({
      select: vi.fn().mockReturnThis(),
      session: vi.fn().mockResolvedValue(null),
    } as never);

    const createdPaymentDoc = {
      _id: new mongoose.Types.ObjectId(PAYMENT_ID),
      invoiceId: invoiceDoc._id,
      ownerId: invoiceDoc.ownerId,
      amount: 3485000,
      method: 'BANK_TRANSFER',
    };

    vi.spyOn(PaymentModel, 'create').mockResolvedValue([createdPaymentDoc] as never);
    vi.spyOn(InvoiceModel, 'findOneAndUpdate').mockResolvedValue({
      ...invoiceDoc,
      status: 'PAID',
    } as never);

    const populatedResult = {
      ...createdPaymentDoc,
      paidAt: new Date(),
    };
    const populateChain = {
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(populatedResult),
    };
    vi.spyOn(PaymentModel, 'findById').mockReturnValue(populateChain as never);

    const result = await recordPayment(OWNER_ID, INVOICE_ID, {
      method: 'BANK_TRANSFER',
      note: 'Chuyển khoản tháng 11',
    });

    expect(result.id).toBe(PAYMENT_ID);
    expect(result.amount).toBe(3485000);
    expect(PaymentModel.create).toHaveBeenCalledTimes(1);
    expect(InvoiceModel.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: invoiceDoc._id, status: 'UNPAID' },
      { $set: { status: 'PAID' } },
      expect.objectContaining({ returnDocument: 'after' })
    );
  });

  it('throws 404 INVOICE_NOT_FOUND when invoice does not exist', async () => {
    mockSession();
    vi.spyOn(InvoiceModel, 'findById').mockReturnValue({
      session: vi.fn().mockResolvedValue(null),
    } as never);

    await expect(
      recordPayment(OWNER_ID, INVOICE_ID, { method: 'CASH' })
    ).rejects.toMatchObject<Partial<AppError>>({
      status: 404,
      code: ERROR_CODES.INVOICE_NOT_FOUND,
    });
  });

  it('throws 403 AUTH_FORBIDDEN when invoice belongs to another owner', async () => {
    mockSession();
    vi.spyOn(InvoiceModel, 'findById').mockReturnValue({
      session: vi.fn().mockResolvedValue({
        _id: new mongoose.Types.ObjectId(INVOICE_ID),
        ownerId: new mongoose.Types.ObjectId(OTHER_OWNER_ID),
        totalAmount: 3000000,
        status: 'UNPAID',
      }),
    } as never);

    await expect(
      recordPayment(OWNER_ID, INVOICE_ID, { method: 'CASH' })
    ).rejects.toMatchObject<Partial<AppError>>({
      status: 403,
      code: ERROR_CODES.AUTH_FORBIDDEN,
    });
  });

  it('throws 409 INVOICE_ALREADY_PAID when invoice is already PAID', async () => {
    mockSession();
    vi.spyOn(InvoiceModel, 'findById').mockReturnValue({
      session: vi.fn().mockResolvedValue({
        _id: new mongoose.Types.ObjectId(INVOICE_ID),
        ownerId: new mongoose.Types.ObjectId(OWNER_ID),
        totalAmount: 3000000,
        status: 'PAID',
      }),
    } as never);

    await expect(
      recordPayment(OWNER_ID, INVOICE_ID, { method: 'CASH' })
    ).rejects.toMatchObject<Partial<AppError>>({
      status: 409,
      code: ERROR_CODES.INVOICE_ALREADY_PAID,
    });
  });

  it('throws 400 PAYMENT_AMOUNT_MISMATCH when provided amount differs from invoice totalAmount', async () => {
    mockSession();
    vi.spyOn(InvoiceModel, 'findById').mockReturnValue({
      session: vi.fn().mockResolvedValue({
        _id: new mongoose.Types.ObjectId(INVOICE_ID),
        ownerId: new mongoose.Types.ObjectId(OWNER_ID),
        totalAmount: 3485000,
        status: 'UNPAID',
      }),
    } as never);

    await expect(
      recordPayment(OWNER_ID, INVOICE_ID, { method: 'CASH', amount: 1000000 })
    ).rejects.toMatchObject<Partial<AppError>>({
      status: 400,
      code: ERROR_CODES.PAYMENT_AMOUNT_MISMATCH,
    });
  });

  it('throws 403 AUTH_FORBIDDEN when reading another owner payment by id', async () => {
    const chain = {
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue({
        _id: new mongoose.Types.ObjectId(PAYMENT_ID),
        ownerId: new mongoose.Types.ObjectId(OTHER_OWNER_ID),
        amount: 3000000,
      }),
    };
    vi.spyOn(PaymentModel, 'findById').mockReturnValue(chain as never);

    await expect(getOwnerPaymentById(OWNER_ID, PAYMENT_ID)).rejects.toMatchObject<
      Partial<AppError>
    >({
      status: 403,
      code: ERROR_CODES.AUTH_FORBIDDEN,
    });
  });
});
