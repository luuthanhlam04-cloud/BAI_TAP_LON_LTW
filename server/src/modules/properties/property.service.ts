import { AppError } from '../../utils/AppError';
import { buildPaginationMeta } from '../../utils/apiResponse';
import { ERROR_CODES } from '../../utils/errorCodes';
import { PropertyModel } from './property.model';
import { RoomModel } from '../rooms/room.model';
import { ContractModel } from '../contracts/contract.model';

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function findOwnedProperty(ownerId: string, propertyId: string) {
  const property = await PropertyModel.findById(propertyId);
  if (!property) {
    throw new AppError(404, ERROR_CODES.PROPERTY_NOT_FOUND, 'Property not found');
  }
  if (String(property.ownerId) !== ownerId) {
    throw new AppError(403, ERROR_CODES.PROPERTY_FORBIDDEN, 'Property is not owned by this owner');
  }
  return property;
}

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
    const search = escapeRegex(query.search);
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { address: { $regex: search, $options: 'i' } },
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
  return findOwnedProperty(ownerId, propertyId);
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
  const property = await findOwnedProperty(ownerId, propertyId);

  if (input.name !== undefined) property.name = input.name;
  if (input.address !== undefined) property.address = input.address;
  if (input.description !== undefined) property.description = input.description;
  if (input.images !== undefined) property.images = input.images;
  await property.save();
  return property;
}

export async function deactivateProperty(ownerId: string, propertyId: string) {
  const property = await findOwnedProperty(ownerId, propertyId);

  const roomIds = await RoomModel.find({ propertyId }).distinct('_id');
  if (await ContractModel.exists({ roomId: { $in: roomIds }, status: 'ACTIVE' })) {
    throw new AppError(
      409,
      ERROR_CODES.VALIDATION_ERROR,
      'Property cannot be deactivated because it has an active contract'
    );
  }

  property.isActive = false;
  await property.save();
  return property;
}
