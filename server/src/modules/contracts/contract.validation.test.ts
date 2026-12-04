import { describe, it, expect } from 'vitest';
import {
  contractIdParamSchema,
  createContractBodySchema,
  listOwnerContractsQuerySchema,
} from './contract.validation';

const VALID_ROOM_ID = '507f1f77bcf86cd799439011';
const VALID_TENANT_ID = '507f1f77bcf86cd799439012';

describe('Contract Zod Validation Schemas (Handbook §15.5, §16)', () => {
  it('accepts a valid contract creation payload', () => {
    const result = createContractBodySchema.safeParse({
      roomId: VALID_ROOM_ID,
      tenantId: VALID_TENANT_ID,
      startDate: '2026-12-01',
      expectedEndDate: '2027-12-01',
      depositAmount: 3000000,
      baseline: {
        electricityCurrent: 1250,
        waterCurrent: 86,
      },
      note: 'Hợp đồng 12 tháng',
    });

    expect(result.success).toBe(true);
  });

  it('allows empty expectedEndDate and normalizes it to undefined', () => {
    const result = createContractBodySchema.safeParse({
      roomId: VALID_ROOM_ID,
      tenantId: VALID_TENANT_ID,
      startDate: '2026-12-01',
      expectedEndDate: '',
      depositAmount: 0,
      baseline: {
        electricityCurrent: 0,
        waterCurrent: 0,
      },
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.expectedEndDate).toBeUndefined();
    }
  });

  it('rejects client-injected ownerId, status, or price override fields', () => {
    const withOwnerId = createContractBodySchema.safeParse({
      roomId: VALID_ROOM_ID,
      tenantId: VALID_TENANT_ID,
      ownerId: '507f1f77bcf86cd799439099',
      startDate: '2026-12-01',
      depositAmount: 3000000,
      baseline: { electricityCurrent: 100, waterCurrent: 10 },
    });
    expect(withOwnerId.success).toBe(false);

    const withRentPrice = createContractBodySchema.safeParse({
      roomId: VALID_ROOM_ID,
      tenantId: VALID_TENANT_ID,
      rentPrice: 1,
      startDate: '2026-12-01',
      depositAmount: 3000000,
      baseline: { electricityCurrent: 100, waterCurrent: 10 },
    });
    expect(withRentPrice.success).toBe(false);
  });

  it('rejects expectedEndDate earlier than startDate', () => {
    const result = createContractBodySchema.safeParse({
      roomId: VALID_ROOM_ID,
      tenantId: VALID_TENANT_ID,
      startDate: '2026-12-10',
      expectedEndDate: '2026-12-01',
      depositAmount: 3000000,
      baseline: { electricityCurrent: 100, waterCurrent: 10 },
    });

    expect(result.success).toBe(false);
  });

  it('rejects negative depositAmount or baseline meter readings or decimal VND', () => {
    const negDeposit = createContractBodySchema.safeParse({
      roomId: VALID_ROOM_ID,
      tenantId: VALID_TENANT_ID,
      startDate: '2026-12-01',
      depositAmount: -100,
      baseline: { electricityCurrent: 100, waterCurrent: 10 },
    });
    expect(negDeposit.success).toBe(false);

    const decimalDeposit = createContractBodySchema.safeParse({
      roomId: VALID_ROOM_ID,
      tenantId: VALID_TENANT_ID,
      startDate: '2026-12-01',
      depositAmount: 3000000.5,
      baseline: { electricityCurrent: 100, waterCurrent: 10 },
    });
    expect(decimalDeposit.success).toBe(false);

    const negBaseline = createContractBodySchema.safeParse({
      roomId: VALID_ROOM_ID,
      tenantId: VALID_TENANT_ID,
      startDate: '2026-12-01',
      depositAmount: 3000000,
      baseline: { electricityCurrent: -5, waterCurrent: 10 },
    });
    expect(negBaseline.success).toBe(false);
  });

  it('rejects malformed ObjectId in params and enforces pagination defaults/limits', () => {
    expect(contractIdParamSchema.safeParse({ id: 'not-an-id' }).success).toBe(false);
    expect(contractIdParamSchema.safeParse({ id: VALID_ROOM_ID }).success).toBe(true);

    const defaultQuery = listOwnerContractsQuerySchema.parse({});
    expect(defaultQuery.page).toBe(1);
    expect(defaultQuery.limit).toBe(10);

    const overLimit = listOwnerContractsQuerySchema.safeParse({ limit: '101' });
    expect(overLimit.success).toBe(false);
  });
});
