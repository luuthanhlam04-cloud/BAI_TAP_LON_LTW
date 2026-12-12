import mongoose from 'mongoose';
import { AppError } from '../../utils/AppError';
import { buildPaginationMeta } from '../../utils/apiResponse';
import { ERROR_CODES } from '../../utils/errorCodes';
import { PropertyModel } from '../properties/property.model';
import { RoomModel } from '../rooms/room.model';
import { ContactRequestModel } from './contactRequest.model';
import type { ContactRequestListQuery, CreateContactRequestInput } from './contactRequest.validation';

export async function createContactRequest(input: CreateContactRequestInput) {
  const room = await RoomModel.findOne({ _id: input.roomId, status: 'AVAILABLE' })
    .populate({ path: 'propertyId', match: { isActive: true }, select: '_id' })
    .lean();

  if (!room || !room.propertyId) {
    throw new AppError(404, ERROR_CODES.ROOM_NOT_AVAILABLE, 'Room is not available for contact requests');
  }

  const propertyId = room.propertyId as unknown as { _id?: unknown };
  if (!propertyId._id || !mongoose.Types.ObjectId.isValid(String(propertyId._id))) {
    throw new AppError(404, ERROR_CODES.ROOM_NOT_AVAILABLE, 'Room is not available for contact requests');
  }
  return ContactRequestModel.create({
    roomId: room._id,
    propertyId: new mongoose.Types.ObjectId(String(propertyId._id)),
    name: input.name,
    phone: input.phone,
    ...(input.email ? { email: input.email } : {}),
    message: input.message,
  });
}

export async function listOwnerContactRequests(ownerId: string, query: ContactRequestListQuery) {
  const propertyIds = await PropertyModel.find({ ownerId }).distinct('_id');
  const filter = { propertyId: { $in: propertyIds } };
  const [items, total] = await Promise.all([
    ContactRequestModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .populate('roomId', 'name')
      .populate('propertyId', 'name')
      .lean(),
    ContactRequestModel.countDocuments(filter),
  ]);
  return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
}
