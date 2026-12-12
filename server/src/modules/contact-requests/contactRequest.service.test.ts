import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RoomModel } from '../rooms/room.model';
import { PropertyModel } from '../properties/property.model';
import { ContactRequestModel } from './contactRequest.model';
import { createContactRequest, listOwnerContactRequests } from './contactRequest.service';
import { ERROR_CODES } from '../../utils/errorCodes';
import mongoose from 'mongoose';

describe('Contact request service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects a guest contact request when the room is unavailable', async () => {
    const query = {
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(null),
    };
    vi.spyOn(RoomModel, 'findOne').mockReturnValue(query as never);

    await expect(createContactRequest({
      roomId: '507f1f77bcf86cd799439011',
      name: 'Guest',
      phone: '+84123456789',
      message: 'I would like to visit.',
    })).rejects.toMatchObject({
      status: 404,
      code: ERROR_CODES.ROOM_NOT_AVAILABLE,
    });

    expect(RoomModel.findOne).toHaveBeenCalledWith({
      _id: '507f1f77bcf86cd799439011',
      status: 'AVAILABLE',
    });
  });

  it('creates a request only for a currently available room in an active property', async () => {
    const roomId = new mongoose.Types.ObjectId('507f1f77bcf86cd799439011');
    const propertyId = new mongoose.Types.ObjectId('507f1f77bcf86cd799439012');
    const query = {
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue({ _id: roomId, propertyId: { _id: propertyId } }),
    };
    vi.spyOn(RoomModel, 'findOne').mockReturnValue(query as never);
    const create = vi.spyOn(ContactRequestModel, 'create').mockResolvedValue({ _id: 'request-id' } as never);

    await createContactRequest({
      roomId: String(roomId),
      name: 'Guest',
      phone: '+84123456789',
      email: 'guest@example.com',
      message: 'I would like to visit.',
    });

    expect(query.populate).toHaveBeenCalledWith({
      path: 'propertyId',
      match: { isActive: true },
      select: '_id',
    });
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      roomId,
      propertyId,
      name: 'Guest',
      phone: '+84123456789',
      email: 'guest@example.com',
    }));
  });

  it('limits owner listings to properties owned by the authenticated owner', async () => {
    const propertyId = new mongoose.Types.ObjectId('507f1f77bcf86cd799439013');
    vi.spyOn(PropertyModel, 'find').mockReturnValue({
      distinct: vi.fn().mockResolvedValue([propertyId]),
    } as never);
    const query = {
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([]),
    };
    vi.spyOn(ContactRequestModel, 'find').mockReturnValue(query as never);
    vi.spyOn(ContactRequestModel, 'countDocuments').mockResolvedValue(0 as never);

    await listOwnerContactRequests('507f1f77bcf86cd799439014', { page: 1, limit: 10 });

    expect(ContactRequestModel.find).toHaveBeenCalledWith({ propertyId: { $in: [propertyId] } });
  });
});
