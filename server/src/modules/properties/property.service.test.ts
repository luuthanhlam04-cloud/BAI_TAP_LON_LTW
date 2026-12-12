import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ContractModel } from '../contracts/contract.model';
import { RoomModel } from '../rooms/room.model';
import { PropertyModel } from './property.model';
import { deactivateProperty, getOwnerProperty, listOwnerProperties } from './property.service';
import { ERROR_CODES } from '../../utils/errorCodes';

const OWNER_ID = '507f1f77bcf86cd799439011';
const OTHER_OWNER_ID = '507f1f77bcf86cd799439012';
const PROPERTY_ID = '507f1f77bcf86cd799439013';

describe('Property service protections', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('escapes special regex characters in owner search text', async () => {
    const query = {
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([]),
    };
    vi.spyOn(PropertyModel, 'find').mockReturnValue(query as never);
    vi.spyOn(PropertyModel, 'countDocuments').mockResolvedValue(0 as never);

    await listOwnerProperties(OWNER_ID, { page: 1, limit: 10, search: '.[x]*' });

    const filter = vi.mocked(PropertyModel.find).mock.calls[0][0] as {
      $or: Array<{ name: { $regex: string } }>;
    };
    expect(filter.$or[0].name.$regex).toBe('\\.\\[x\\]\\*');
  });

  it('returns 403 when an owner requests another owner property', async () => {
    vi.spyOn(PropertyModel, 'findById').mockResolvedValue({
      _id: PROPERTY_ID,
      ownerId: OTHER_OWNER_ID,
    } as never);

    await expect(getOwnerProperty(OWNER_ID, PROPERTY_ID)).rejects.toMatchObject({
      status: 403,
      code: ERROR_CODES.PROPERTY_FORBIDDEN,
    });
  });

  it('allows deactivation with rooms and ended history, but blocks an active contract', async () => {
    const property = {
      _id: PROPERTY_ID,
      ownerId: OWNER_ID,
      isActive: true,
      save: vi.fn().mockResolvedValue(undefined),
    };
    vi.spyOn(PropertyModel, 'findById').mockResolvedValue(property as never);
    vi.spyOn(RoomModel, 'find').mockReturnValue({
      distinct: vi.fn().mockResolvedValue(['507f1f77bcf86cd799439014']),
    } as never);
    const activeContract = vi.spyOn(ContractModel, 'exists').mockResolvedValue(null as never);

    await deactivateProperty(OWNER_ID, PROPERTY_ID);

    expect(activeContract).toHaveBeenCalledWith({
      roomId: { $in: ['507f1f77bcf86cd799439014'] },
      status: 'ACTIVE',
    });
    expect(property.isActive).toBe(false);
    expect(property.save).toHaveBeenCalledOnce();

    property.isActive = true;
    activeContract.mockResolvedValue({ _id: 'active-contract' } as never);
    await expect(deactivateProperty(OWNER_ID, PROPERTY_ID)).rejects.toMatchObject({
      status: 409,
      code: ERROR_CODES.VALIDATION_ERROR,
    });
  });
});
