import { z } from 'zod';
import { DEFAULT_LIMIT, DEFAULT_PAGE, MAX_LIMIT } from '../../utils/apiResponse';
import { objectIdSchema } from '../../utils/objectId';

export const createContactRequestSchema = z.object({
  roomId: objectIdSchema,
  name: z.string().trim().min(1).max(120),
  phone: z.string()
    .trim()
    .min(7)
    .max(30)
    .regex(/^[+\d\s().-]+$/)
    .refine((value) => value.replace(/\D/g, '').length >= 7, 'Phone number must contain at least 7 digits'),
  email: z.union([z.string().trim().email().max(254), z.literal('')]).optional(),
  message: z.string().trim().min(1).max(2000),
}).strict();

export const contactRequestListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(DEFAULT_PAGE),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
});

export type CreateContactRequestInput = z.infer<typeof createContactRequestSchema>;
export type ContactRequestListQuery = z.infer<typeof contactRequestListQuerySchema>;
