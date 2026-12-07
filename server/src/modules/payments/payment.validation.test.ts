import { describe, it, expect } from 'vitest';
import {
  createPaymentBodySchema,
  invoiceIdParamSchema,
  listPaymentsQuerySchema,
  paymentIdParamSchema,
} from './payment.validation';

const VALID_ID = '507f1f77bcf86cd799439011';

describe('Payment Validation Schemas (Handbook §15.8 & §16)', () => {
  it('validates invoiceId and payment id ObjectId params', () => {
    expect(invoiceIdParamSchema.safeParse({ invoiceId: VALID_ID }).success).toBe(true);
    expect(invoiceIdParamSchema.safeParse({ invoiceId: 'bad-id' }).success).toBe(false);

    expect(paymentIdParamSchema.safeParse({ id: VALID_ID }).success).toBe(true);
    expect(paymentIdParamSchema.safeParse({ id: '123' }).success).toBe(false);
  });

  it('validates createPaymentBodySchema with or without optional amount', () => {
    const minimal = createPaymentBodySchema.safeParse({
      method: 'BANK_TRANSFER',
      note: 'Chuyển khoản tháng 11',
    });
    expect(minimal.success).toBe(true);

    const withAmount = createPaymentBodySchema.safeParse({
      method: 'CASH',
      amount: 3485000,
    });
    expect(withAmount.success).toBe(true);
  });

  it('rejects invalid method, negative/float amount, or unknown fields', () => {
    expect(
      createPaymentBodySchema.safeParse({ method: 'CREDIT_CARD' }).success
    ).toBe(false);

    expect(
      createPaymentBodySchema.safeParse({ method: 'CASH', amount: -100 }).success
    ).toBe(false);

    expect(
      createPaymentBodySchema.safeParse({ method: 'CASH', amount: 100.5 }).success
    ).toBe(false);

    expect(
      createPaymentBodySchema.safeParse({
        method: 'CASH',
        ownerId: VALID_ID,
      }).success
    ).toBe(false);
  });

  it('parses listPaymentsQuerySchema with defaults and period validation', () => {
    const parsed = listPaymentsQuerySchema.parse({});
    expect(parsed.page).toBe(1);
    expect(parsed.limit).toBe(10);

    expect(
      listPaymentsQuerySchema.safeParse({ period: '2026-11', method: 'CASH' }).success
    ).toBe(true);
    expect(
      listPaymentsQuerySchema.safeParse({ period: '2026-13' }).success
    ).toBe(false);
  });
});
