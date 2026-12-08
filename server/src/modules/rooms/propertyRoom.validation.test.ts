import { describe, expect, it } from 'vitest';
import {
  propertyBodySchema,
  listPropertiesQuerySchema,
} from '../properties/property.validation';
import {
  roomBodySchema,
  updateRoomBodySchema,
  listRoomsQuerySchema,
  publicRoomsQuerySchema,
} from './room.validation';

const PROPERTY_ID = '507f1f77bcf86cd799439011';

describe('Property and Room validation (Handbook §15.2, §15.3)', () => {
  it('accepts valid property and room payloads with image URLs', () => {
    expect(propertyBodySchema.safeParse({
      name: 'Nhà trọ An Bình',
      address: '123 Nguyễn Văn Cừ',
      images: ['https://example.com/property.jpg'],
    }).success).toBe(true);

    expect(roomBodySchema.safeParse({
      propertyId: PROPERTY_ID,
      name: 'P101',
      area: 20,
      rentPrice: 3000000,
      electricityUnitPrice: 3500,
      waterUnitPrice: 25000,
      serviceFee: 100000,
      images: ['https://example.com/room.jpg'],
    }).success).toBe(true);
  });

  it('rejects missing required fields and invalid numeric values', () => {
    expect(roomBodySchema.safeParse({
      propertyId: PROPERTY_ID,
      name: '',
      area: 0,
      rentPrice: -1,
      electricityUnitPrice: 3500,
      waterUnitPrice: 25000,
      serviceFee: 100000,
    }).success).toBe(false);

    expect(propertyBodySchema.safeParse({
      name: '',
      address: '',
    }).success).toBe(false);
  });

  it('allows partial room updates but rejects injected status', () => {
    expect(updateRoomBodySchema.safeParse({ area: 25 }).success).toBe(true);
    expect(updateRoomBodySchema.safeParse({ status: 'OCCUPIED' }).success).toBe(false);
  });

  it('applies pagination defaults and public price/area filters', () => {
    expect(listRoomsQuerySchema.parse({}).page).toBe(1);
    expect(listRoomsQuerySchema.parse({}).limit).toBe(10);
    expect(listPropertiesQuerySchema.parse({}).page).toBe(1);

    expect(publicRoomsQuerySchema.safeParse({
      minPrice: 1000000,
      maxPrice: 5000000,
      minArea: 15,
    }).success).toBe(true);
    expect(publicRoomsQuerySchema.safeParse({
      minPrice: 5000000,
      maxPrice: 1000000,
    }).success).toBe(false);
  });
});
