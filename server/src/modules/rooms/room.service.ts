import { AppError } from '../../utils/AppError';
import { buildPaginationMeta } from '../../utils/apiResponse';
import { ERROR_CODES } from '../../utils/errorCodes';
import { PropertyModel } from '../properties/property.model';
import { ContractModel } from '../contracts/contract.model';
import { InvoiceModel } from '../invoices/invoice.model';
import { RoomModel } from './room.model';

export interface RoomInput {
  propertyId: string;
  name: string;
  area: number;
  rentPrice: number;
  electricityUnitPrice: number;
  waterUnitPrice: number;
  serviceFee: number;
  description?: string;
  images?: string[];
}

export interface RoomListQuery {
  page: number;
  limit: number;
  propertyId?: string;
  status?: 'AVAILABLE' | 'OCCUPIED';
}

async function requireOwnedProperty(ownerId: string, propertyId: string) {
  const property = await PropertyModel.findOne({
    _id: propertyId,
    ownerId,
  }).lean();
  if (!property) {
    throw new AppError(404, ERROR_CODES.PROPERTY_NOT_FOUND, 'Property not found');
  }
  if (!property.isActive) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Property is inactive');
  }
  return property;
}

export async function listOwnerRooms(ownerId: string, query: RoomListQuery) {
  const ownedProperties = await PropertyModel.find({ ownerId }).distinct('_id');
  const filter: Record<string, unknown> = { propertyId: { $in: ownedProperties } };
  if (query.propertyId) {
    if (!ownedProperties.some((id) => String(id) === query.propertyId)) {
      throw new AppError(403, ERROR_CODES.PROPERTY_FORBIDDEN, 'Property is not owned by this owner');
    }
    filter.propertyId = query.propertyId;
  }
  if (query.status) filter.status = query.status;

  const [items, total] = await Promise.all([
    RoomModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .populate('propertyId', 'name address')
      .lean(),
    RoomModel.countDocuments(filter),
  ]);

  return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
}

export async function getOwnerRoom(ownerId: string, roomId: string) {
  const room = await RoomModel.findById(roomId).populate('propertyId', 'name address ownerId').lean();
  if (!room) throw new AppError(404, ERROR_CODES.ROOM_NOT_FOUND, 'Room not found');
  const property = room.propertyId as unknown as { ownerId?: unknown };
  if (String(property.ownerId ?? '') !== ownerId) {
    throw new AppError(403, ERROR_CODES.PROPERTY_FORBIDDEN, 'Room is not owned by this owner');
  }
  return room;
}

export async function createRoom(ownerId: string, input: RoomInput) {
  await requireOwnedProperty(ownerId, input.propertyId);
  const escapedName = input.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const duplicate = await RoomModel.exists({
    propertyId: input.propertyId,
    name: { $regex: `^${escapedName}$`, $options: 'i' },
  });
  if (duplicate) {
    throw new AppError(
      409,
      ERROR_CODES.ROOM_DUPLICATE_NAME,
      'Room name already exists in this property'
    );
  }
  return RoomModel.create({
    propertyId: input.propertyId,
    name: input.name,
    area: input.area,
    rentPrice: input.rentPrice,
    electricityUnitPrice: input.electricityUnitPrice,
    waterUnitPrice: input.waterUnitPrice,
    serviceFee: input.serviceFee,
    description: input.description,
    images: input.images ?? [],
    status: 'AVAILABLE',
  });
}

export async function updateRoom(ownerId: string, roomId: string, input: Partial<RoomInput>) {
  const room = await RoomModel.findById(roomId);
  if (!room) throw new AppError(404, ERROR_CODES.ROOM_NOT_FOUND, 'Room not found');

  const currentProperty = await PropertyModel.findOne({
    _id: room.propertyId,
    ownerId,
  }).lean();
  if (!currentProperty) {
    throw new AppError(403, ERROR_CODES.PROPERTY_FORBIDDEN, 'Room is not owned by this owner');
  }

  if (input.propertyId && String(input.propertyId) !== String(room.propertyId)) {
    if (room.status !== 'AVAILABLE') {
      throw new AppError(409, ERROR_CODES.ROOM_ALREADY_OCCUPIED, 'Cannot move an occupied room');
    }
    await requireOwnedProperty(ownerId, input.propertyId);
    room.propertyId = input.propertyId as never;
  }

  if (input.name !== undefined) {
    const escapedName = input.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const duplicate = await RoomModel.findOne({
      _id: { $ne: roomId },
      propertyId: room.propertyId,
      name: { $regex: `^${escapedName}$`, $options: 'i' },
    }).lean();
    if (duplicate) {
      throw new AppError(
        409,
        ERROR_CODES.ROOM_DUPLICATE_NAME,
        'Room name already exists in this property'
      );
    }
  }

  if (input.name !== undefined) room.name = input.name;
  if (input.area !== undefined) room.area = input.area;
  if (input.rentPrice !== undefined) room.rentPrice = input.rentPrice;
  if (input.electricityUnitPrice !== undefined) room.electricityUnitPrice = input.electricityUnitPrice;
  if (input.waterUnitPrice !== undefined) room.waterUnitPrice = input.waterUnitPrice;
  if (input.serviceFee !== undefined) room.serviceFee = input.serviceFee;
  if (input.description !== undefined) room.description = input.description;
  if (input.images !== undefined) room.images = input.images;

  await room.save();
  return room;
}

export async function deleteRoom(ownerId: string, roomId: string) {
  const room = await RoomModel.findById(roomId);
  if (!room) throw new AppError(404, ERROR_CODES.ROOM_NOT_FOUND, 'Room not found');

  const owned = await PropertyModel.exists({ _id: room.propertyId, ownerId });
  if (!owned) throw new AppError(403, ERROR_CODES.PROPERTY_FORBIDDEN, 'Room is not owned by this owner');

  if (room.status === 'OCCUPIED' || await ContractModel.exists({ roomId })) {
    throw new AppError(
      409,
      ERROR_CODES.VALIDATION_ERROR,
      'Room cannot be deleted because it has contract or invoice history'
    );
  }
  if (await InvoiceModel.exists({ roomId })) {
    throw new AppError(409, ERROR_CODES.VALIDATION_ERROR, 'Room cannot be deleted because it has invoice history');
  }

  await RoomModel.deleteOne({ _id: roomId });
}

export interface PublicRoomQuery {
  page: number;
  limit: number;
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  propertyId?: string;
}

export async function listPublicRooms(query: PublicRoomQuery) {
  const activeProperties = await PropertyModel.find({ isActive: true }).distinct('_id');
  const filter: Record<string, unknown> = {
    status: 'AVAILABLE',
    propertyId: { $in: activeProperties },
  };
  if (query.propertyId) {
    const propertyId = query.propertyId.toLowerCase();
    if (!activeProperties.some((id) => String(id).toLowerCase() === propertyId)) {
      return {
        items: [],
        meta: buildPaginationMeta(query.page, query.limit, 0),
      };
    }
    filter.propertyId = { $in: activeProperties, $eq: propertyId };
  }
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.rentPrice = {};
    if (query.minPrice !== undefined) (filter.rentPrice as Record<string, number>).$gte = query.minPrice;
    if (query.maxPrice !== undefined) (filter.rentPrice as Record<string, number>).$lte = query.maxPrice;
  }
  if (query.minArea !== undefined) filter.area = { $gte: query.minArea };

  const [items, total] = await Promise.all([
    RoomModel.find(filter)
      .select('_id name area rentPrice serviceFee description images propertyId status')
      .populate('propertyId', 'name address')
      .sort({ rentPrice: 1, createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),
    RoomModel.countDocuments(filter),
  ]);

  return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
}

export async function getPublicRoom(roomId: string) {
  const room = await RoomModel.findOne({ _id: roomId, status: 'AVAILABLE' })
    .select('_id name area rentPrice serviceFee description images propertyId status')
    .populate({
      path: 'propertyId',
      match: { isActive: true },
      select: 'name address',
    })
    .lean();

  if (!room || !room.propertyId) {
    throw new AppError(404, ERROR_CODES.ROOM_NOT_FOUND, 'Public room not found');
  }
  return room;
}
