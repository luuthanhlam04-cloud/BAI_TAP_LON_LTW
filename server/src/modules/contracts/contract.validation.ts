import { z } from 'zod';
import { objectIdSchema } from '../../utils/objectId';
import { parseBusinessDate } from '../../utils/date';
import { DEFAULT_LIMIT, DEFAULT_PAGE, MAX_LIMIT } from '../../utils/apiResponse';

const MAX_PAGE = 100_000;

const validDateStringSchema = z
  .string()
  .trim()
  .min(1, 'Date is required')
  .refine(
    (value) => {
      try {
        parseBusinessDate(value);
        return true;
      } catch {
        return false;
      }
    },
    { message: 'Invalid date format (expected YYYY-MM-DD or ISO-8601 with timezone)' }
  );

export const contractIdParamSchema = z
  .object({
    id: objectIdSchema,
  })
  .strict();

export const createContractBodySchema = z
  .object({
    roomId: objectIdSchema,
    tenantId: objectIdSchema,
    startDate: validDateStringSchema,
    expectedEndDate: z
      .union([validDateStringSchema, z.literal('')])
      .optional()
      .transform((val) => (val === '' ? undefined : val)),
    depositAmount: z
      .number()
      .int('Deposit amount must be an integer (VND)')
      .min(0, 'Deposit amount cannot be negative'),
    baseline: z
      .object({
        electricityCurrent: z
          .number()
          .finite()
          .min(0, 'Baseline electricity reading cannot be negative'),
        waterCurrent: z
          .number()
          .finite()
          .min(0, 'Baseline water reading cannot be negative'),
      })
      .strict(),
    note: z.string().trim().max(1000).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.expectedEndDate) {
      const start = parseBusinessDate(data.startDate);
      const expectedEnd = parseBusinessDate(data.expectedEndDate);
      if (expectedEnd.getTime() < start.getTime()) {
        ctx.addIssue({
          code: 'custom',
          path: ['expectedEndDate'],
          message: 'Expected end date cannot be earlier than start date',
        });
      }
    }
  });

export const endContractBodySchema = z
  .object({
    note: z.string().trim().max(1000).optional(),
  })
  .strict()
  .optional()
  .default({});

export const listOwnerContractsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(MAX_PAGE).default(DEFAULT_PAGE),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
  status: z.enum(['ACTIVE', 'ENDED']).optional(),
  roomId: objectIdSchema.optional(),
  tenantId: objectIdSchema.optional(),
  propertyId: objectIdSchema.optional(),
  search: z.string().trim().max(100).optional(),
});

export const listTenantContractsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(MAX_PAGE).default(DEFAULT_PAGE),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
  status: z.enum(['ACTIVE', 'ENDED']).optional(),
});
