import { beforeEach, describe, expect, it, vi } from 'vitest';
import mongoose from 'mongoose';
import { PropertyModel } from '../properties/property.model';
import { RoomModel } from './room.model';
import { listPublicRooms } from './room.service';

const ACTIVE_PROPERTY_ID = new mongoose.Types.ObjectId('507f1f77bcf86cd799439011');
const INACTIVE_PROPERTY_ID = '507f1f77bcf86cd799439012';

describe('Public room filtering', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('does not replace the active-property filter with an inactive propertyId', async () => {
    const distinct = vi.fn().mockResolvedValue([ACTIVE_PROPERTY_ID]);
    vi.spyOn(PropertyModel, 'find').mockReturnValue({ distinct } as never);
    const roomFind = vi.spyOn(RoomModel, 'find');
    const countDocuments = vi.spyOn(RoomModel, 'countDocuments');

    const result = await listPublicRooms({
      page: 1,
      limit: 12,
      propertyId: INACTIVE_PROPERTY_ID,
    });

    expect(result.items).toEqual([]);
    expect(result.meta.total).toBe(0);
    expect(roomFind).not.toHaveBeenCalled();
    expect(countDocuments).not.toHaveBeenCalled();
  });

  it('keeps the active property restriction when filtering a public listing', async () => {
    const distinct = vi.fn().mockResolvedValue([ACTIVE_PROPERTY_ID]);
    vi.spyOn(PropertyModel, 'find').mockReturnValue({ distinct } as never);
    const query = {
      select: vi.fn().mockReturnThis(),
      populate: vi.fn().mockReturnThis(),
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([]),
    };
    vi.spyOn(RoomModel, 'find').mockReturnValue(query as never);
    vi.spyOn(RoomModel, 'countDocuments').mockResolvedValue(0 as never);

    await listPublicRooms({ page: 1, limit: 12, propertyId: String(ACTIVE_PROPERTY_ID) });

    expect(RoomModel.find).toHaveBeenCalledWith(expect.objectContaining({
      propertyId: {
        $in: [ACTIVE_PROPERTY_ID],
        $eq: String(ACTIVE_PROPERTY_ID),
      },
    }));
  });
});
