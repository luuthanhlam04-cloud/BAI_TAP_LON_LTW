import { AppError } from '../../utils/AppError';
import { buildPaginationMeta } from '../../utils/apiResponse';
import { ERROR_CODES } from '../../utils/errorCodes';
import { PropertyModel } from './property.model';
import { RoomModel } from '../rooms/room.model';

export interface PropertyInput {
  name: string;
  address: string;
  description?: string;
  images?: string[];
}

export interface PropertyListQuery {
  page: number;
  limit: number;
  search?: string;
  isActive?: boolean;
}

export async function listOwnerProperties(ownerId: string, query: PropertyListQuery) {
  const filter: Record<string, unknown> = { ownerId };
  if (query.isActive !== undefined) filter.isActive = query.isActive;
  if (query.search) {
    filter.$or = [
      { name: { $regex: query.search, $options: 'i' } },
      { address: { $regex: query.search, $options: 'i' } },
    ];
  }

  const [items, total] = await Promise.all([
    PropertyModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),
    PropertyModel.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

export async function getOwnerProperty(ownerId: string, propertyId: string) {
  const property = await PropertyModel.findOne({ _id: propertyId, ownerId }).lean();
  if (!property) {
    throw new AppError(404, ERROR_CODES.PROPERTY_NOT_FOUND, 'Property not found');
  }
  return property;
}

export async function createProperty(ownerId: string, input: PropertyInput) {
  return PropertyModel.create({
    ownerId,
    name: input.name,
    address: input.address,
    description: input.description,
    images: input.images ?? [],
  });
}

export async function updateProperty(ownerId: string, propertyId: string, input: Partial<PropertyInput>) {
  const property = await PropertyModel.findOne({ _id: propertyId, ownerId });
  if (!property) {
    throw new AppError(404, ERROR_CODES.PROPERTY_NOT_FOUND, 'Property not found');
  }

  if (input.name !== undefined) property.name = input.name;
  if (input.address !== undefined) property.address = input.address;
  if (input.description !== undefined) property.description = input.description;
  if (input.images !== undefined) property.images = input.images;
  await property.save();
  return property;
}

export async function deactivateProperty(ownerId: string, propertyId: string) {
  const property = await PropertyModel.findOne({ _id: propertyId, ownerId });
  if (!property) {
    throw new AppError(404, ERROR_CODES.PROPERTY_NOT_FOUND, 'Property not found');
  }

  const roomIds = await RoomModel.find({ propertyId }).distinct('_id');
  if (roomIds.length > 0) {
    throw new AppError(
      409,
      ERROR_CODES.VALIDATION_ERROR,
      'Property cannot be deactivated because it still has rooms'
    );
  }

  property.isActive = false;
  await property.save();
  return property;
}
