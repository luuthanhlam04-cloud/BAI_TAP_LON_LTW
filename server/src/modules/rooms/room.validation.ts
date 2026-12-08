import { z } from 'zod';
import { objectIdSchema } from '../../utils/objectId';
import { DEFAULT_LIMIT, DEFAULT_PAGE, MAX_LIMIT } from '../../utils/apiResponse';

export const roomIdParamSchema = z.object({
  id: objectIdSchema,
}).strict();

const nonNegativeNumber = z.number().finite().min(0);

export const roomBodySchema = z.object({
  propertyId: objectIdSchema,
  name: z.string().trim().min(1).max(100),
  area: z.number().finite().positive(),
  rentPrice: nonNegativeNumber,
  electricityUnitPrice: nonNegativeNumber,
  waterUnitPrice: nonNegativeNumber,
  serviceFee: nonNegativeNumber,
  description: z.string().trim().max(2000).optional(),
  images: z.array(z.string().url()).max(5).optional(),
}).strict();

export const updateRoomBodySchema = roomBodySchema.partial();

export const listRoomsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(DEFAULT_PAGE),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
  propertyId: objectIdSchema.optional(),
  status: z.enum(['AVAILABLE', 'OCCUPIED']).optional(),
});

export const publicRoomsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(DEFAULT_PAGE),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
  minPrice: z.coerce.number().finite().min(0).optional(),
  maxPrice: z.coerce.number().finite().min(0).optional(),
  minArea: z.coerce.number().finite().min(0).optional(),
  propertyId: objectIdSchema.optional(),
}).refine(
  (value) => value.minPrice === undefined || value.maxPrice === undefined || value.minPrice <= value.maxPrice,
  { message: 'minPrice cannot be greater than maxPrice' }
);
