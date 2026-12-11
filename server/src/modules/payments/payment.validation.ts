import { z } from 'zod';
import { DEFAULT_LIMIT, DEFAULT_PAGE, MAX_LIMIT } from '../../utils/apiResponse';
import { isValidPeriod } from '../../utils/date';
import { objectIdSchema } from '../../utils/objectId';

const MAX_PAGE = 100_000;

export const invoiceIdParamSchema = z
  .object({
    invoiceId: objectIdSchema,
  })
  .strict();

export const paymentIdParamSchema = z
  .object({
    id: objectIdSchema,
  })
  .strict();

export const createPaymentBodySchema = z
  .object({
    method: z.enum(['CASH', 'BANK_TRANSFER', 'OTHER']),
    amount: z
      .number()
      .int('Payment amount must be an integer (VND)')
      .min(0, 'Payment amount cannot be negative')
      .optional(),
    note: z.string().trim().max(500).optional(),
  })
  .strict();

export const listPaymentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(MAX_PAGE).default(DEFAULT_PAGE),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
  method: z.enum(['CASH', 'BANK_TRANSFER', 'OTHER']).optional(),
  invoiceId: objectIdSchema.optional(),
  period: z
    .string()
    .trim()
    .refine((val) => isValidPeriod(val), {
      message: 'Invalid period format (expected YYYY-MM)',
    })
    .optional(),
  search: z.string().trim().max(100).optional(),
});
