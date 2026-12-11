import { z } from 'zod';
import { DEFAULT_LIMIT, DEFAULT_PAGE, MAX_LIMIT } from '../../utils/apiResponse';
import { isValidPeriod } from '../../utils/date';
import { objectIdSchema } from '../../utils/objectId';

const MAX_PAGE = 100_000;

export const tenantInvoiceIdParamSchema = z
  .object({
    id: objectIdSchema,
  })
  .strict();

export const listTenantInvoicesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(MAX_PAGE).default(DEFAULT_PAGE),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
  status: z.enum(['UNPAID', 'PAID']).optional(),
  period: z
    .string()
    .trim()
    .refine((val) => isValidPeriod(val), {
      message: 'Invalid period format (expected YYYY-MM)',
    })
    .optional(),
});

export type ListTenantInvoicesQuery = z.infer<typeof listTenantInvoicesQuerySchema>;
