import { z } from 'zod';
import { objectIdSchema } from '../../utils/objectId';
import { DEFAULT_LIMIT, DEFAULT_PAGE, MAX_LIMIT } from '../../utils/apiResponse';

export const propertyIdParamSchema = z.object({
  id: objectIdSchema,
}).strict();

export const propertyBodySchema = z.object({
  name: z.string().trim().min(1).max(150),
  address: z.string().trim().min(1).max(300),
  description: z.string().trim().max(2000).optional(),
  images: z.array(z.string().url()).max(5).optional(),
}).strict();

export const updatePropertyBodySchema = propertyBodySchema.partial();

export const listPropertiesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(DEFAULT_PAGE),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
  search: z.string().trim().max(100).optional(),
  isActive: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
});
