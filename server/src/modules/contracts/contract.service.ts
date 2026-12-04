import mongoose from 'mongoose';
import { AppError } from '../../utils/AppError';
import { ERROR_CODES } from '../../utils/errorCodes';
import { buildPaginationMeta } from '../../utils/apiResponse';
import { parseBusinessDate } from '../../utils/date';
import { PropertyModel } from '../properties/property.model';
import { RoomModel } from '../rooms/room.model';
import { UserModel } from '../users/user.model';
import { MeterReadingModel } from '../meter-readings/meterReading.model';
import { ContractModel, IContract } from './contract.model';
import {
  ContractBaselineSummary,
  CreateContractInput,
  EndContractInput,
  ListOwnerContractsQuery,
  ListTenantContractsQuery,
  RoomReconciliationReport,
  RoomStatusMismatch,
} from './contract.type';

const MAX_NOTE_LENGTH = 1000;

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface MongoLikeError {
  code?: number;
  codeName?: string;
  keyPattern?: Record<string, unknown>;
  message?: string;
}

function getMongoError(err: unknown): MongoLikeError | null {
  if (err && typeof err === 'object') {
    return err as MongoLikeError;
  }
  return null;
}

function isStandaloneTransactionError(err: unknown): boolean {
  const mongoErr = getMongoError(err);
  if (!mongoErr) return false;
  return (
    mongoErr.code === 20 ||
    mongoErr.codeName === 'IllegalOperation' ||
    Boolean(
      mongoErr.message &&
        mongoErr.message.includes('Transaction numbers are only allowed on a replica set')
    )
  );
}

function appendTerminationNote(existingNote: string | undefined, endNote: string): string {
  const trimmedEnd = endNote.trim();
  if (!trimmedEnd) {
    return existingNote ?? '';
  }
  const formattedEnd = `[Kết thúc hợp đồng]: ${trimmedEnd}`;
  const trimmedExisting = existingNote?.trim();
  const combined = trimmedExisting
    ? `${trimmedExisting}\n${formattedEnd}`
    : formattedEnd;
  return combined.slice(0, MAX_NOTE_LENGTH);
}

function serializeContract(
  doc: IContract | Record<string, unknown>,
  baseline?: ContractBaselineSummary | null
) {
  const plain =
    typeof (doc as IContract).toObject === 'function'
      ? (doc as IContract).toObject()
      : doc;

  const result: Record<string, unknown> = {
    id: String(plain._id),
    ...plain,
  };

  if (baseline !== undefined) {
    result.baseline = baseline;
  }

  return result;
}

/**
 * Workflow 2 — Tạo hợp đồng (Handbook V1.1.1 §8.3, §15.5, §23, §34, §58):
 * Thực hiện trong một MongoDB transaction:
 * 1. Đọc lại Room, Property (ownership + isActive) và Tenant (role + isActive) trong session
 * 2. Snapshot giá hiện tại từ Room (rentPrice, electricityUnitPrice, waterUnitPrice, serviceFee)
 * 3. Tạo Contract ACTIVE (ownerId lấy từ JWT)
 * 4. Tạo MeterReading BASELINE (period = "BASELINE", previous = 0, current = chỉ số bàn giao)
 * 5. Cập nhật Room.status thành OCCUPIED
 */
export async function createContract(ownerId: string, input: CreateContractInput) {
  const room = await RoomModel.findById(input.roomId).lean();
  if (!room) {
    throw new AppError(404, ERROR_CODES.ROOM_NOT_FOUND, 'Room not found');
  }

  const property = await PropertyModel.findById(room.propertyId).lean();
  if (!property) {
    throw new AppError(404, ERROR_CODES.PROPERTY_NOT_FOUND, 'Property not found');
  }

  if (String(property.ownerId) !== ownerId) {
    throw new AppError(
      403,
      ERROR_CODES.PROPERTY_FORBIDDEN,
      'You do not have permission to create a contract for this property'
    );
  }

  if (!property.isActive) {
    throw new AppError(
      409,
      ERROR_CODES.ROOM_NOT_AVAILABLE,
      'Property is inactive; cannot create a new contract'
    );
  }

  if (room.status !== 'AVAILABLE') {
    throw new AppError(
      409,
      ERROR_CODES.ROOM_ALREADY_OCCUPIED,
      'Room is already occupied'
    );
  }

  const existingActiveContract = await ContractModel.findOne({
    roomId: room._id,
    status: 'ACTIVE',
  })
    .select('_id')
    .lean();

  if (existingActiveContract) {
    throw new AppError(
      409,
      ERROR_CODES.CONTRACT_ALREADY_ACTIVE,
      'Room already has an active contract'
    );
  }

  const tenant = await UserModel.findById(input.tenantId)
    .select('_id fullName email phone role isActive')
    .lean();

  if (!tenant) {
    throw new AppError(404, ERROR_CODES.USER_NOT_FOUND, 'Tenant account not found');
  }

  if (tenant.role !== 'TENANT') {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Selected user must have role TENANT'
    );
  }

  if (!tenant.isActive) {
    throw new AppError(
      403,
      ERROR_CODES.USER_INACTIVE,
      'Cannot create contract for a deactivated tenant account'
    );
  }

  const startDate = parseBusinessDate(input.startDate);
  const expectedEndDate = input.expectedEndDate
    ? parseBusinessDate(input.expectedEndDate)
    : undefined;

  if (expectedEndDate && expectedEndDate.getTime() < startDate.getTime()) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Expected end date cannot be earlier than start date'
    );
  }

  const session = await mongoose.startSession();
  let createdContractId: mongoose.Types.ObjectId | null = null;
  let baselineSummary: ContractBaselineSummary | null = null;

  try {
    await session.withTransaction(async () => {
      // Đọc lại Room, Property và Tenant trong cùng transaction để tránh TOCTOU
      const [txRoom, txProperty, txTenant] = await Promise.all([
        RoomModel.findById(room._id).session(session),
        PropertyModel.findById(room.propertyId).session(session),
        UserModel.findById(tenant._id).select('_id role isActive').session(session),
      ]);

      if (!txRoom) {
        throw new AppError(404, ERROR_CODES.ROOM_NOT_FOUND, 'Room not found');
      }

      if (!txProperty) {
        throw new AppError(404, ERROR_CODES.PROPERTY_NOT_FOUND, 'Property not found');
      }

      if (String(txProperty.ownerId) !== ownerId) {
        throw new AppError(
          403,
          ERROR_CODES.PROPERTY_FORBIDDEN,
          'You do not have permission to create a contract for this property'
        );
      }

      if (!txProperty.isActive) {
        throw new AppError(
          409,
          ERROR_CODES.ROOM_NOT_AVAILABLE,
          'Property is inactive; cannot create a new contract'
        );
      }

      if (txRoom.status !== 'AVAILABLE') {
        throw new AppError(
          409,
          ERROR_CODES.ROOM_ALREADY_OCCUPIED,
          'Room is no longer available'
        );
      }

      if (!txTenant) {
        throw new AppError(404, ERROR_CODES.USER_NOT_FOUND, 'Tenant account not found');
      }

      if (txTenant.role !== 'TENANT') {
        throw new AppError(
          400,
          ERROR_CODES.VALIDATION_ERROR,
          'Selected user must have role TENANT'
        );
      }

      if (!txTenant.isActive) {
        throw new AppError(
          403,
          ERROR_CODES.USER_INACTIVE,
          'Cannot create contract for a deactivated tenant account'
        );
      }

      const [createdContract] = await ContractModel.create(
        [
          {
            roomId: txRoom._id,
            tenantId: txTenant._id,
            ownerId: new mongoose.Types.ObjectId(ownerId),
            startDate,
            ...(expectedEndDate ? { expectedEndDate } : {}),
            rentPrice: txRoom.rentPrice,
            electricityUnitPrice: txRoom.electricityUnitPrice,
            waterUnitPrice: txRoom.waterUnitPrice,
            serviceFee: txRoom.serviceFee,
            depositAmount: input.depositAmount,
            status: 'ACTIVE',
            ...(input.note ? { note: input.note } : {}),
          },
        ],
        { session }
      );

      const [createdBaseline] = await MeterReadingModel.create(
        [
          {
            roomId: txRoom._id,
            contractId: createdContract._id,
            readingType: 'BASELINE',
            period: 'BASELINE',
            electricityPrevious: 0,
            electricityCurrent: input.baseline.electricityCurrent,
            waterPrevious: 0,
            waterCurrent: input.baseline.waterCurrent,
            recordedBy: new mongoose.Types.ObjectId(ownerId),
            recordedAt: new Date(),
          },
        ],
        { session }
      );

      const updatedRoom = await RoomModel.findOneAndUpdate(
        { _id: txRoom._id, status: 'AVAILABLE' },
        { $set: { status: 'OCCUPIED' } },
        { new: true, session }
      );

      if (!updatedRoom) {
        throw new AppError(
          409,
          ERROR_CODES.ROOM_ALREADY_OCCUPIED,
          'Room status changed concurrently; contract creation aborted'
        );
      }

      createdContractId = createdContract._id;
      baselineSummary = {
        id: String(createdBaseline._id),
        readingType: 'BASELINE',
        period: 'BASELINE',
        electricityPrevious: createdBaseline.electricityPrevious,
        electricityCurrent: createdBaseline.electricityCurrent,
        waterPrevious: createdBaseline.waterPrevious,
        waterCurrent: createdBaseline.waterCurrent,
        recordedAt: createdBaseline.recordedAt,
      };
    });
  } catch (err) {
    const mongoErr = getMongoError(err);
    if (mongoErr?.code === 11000) {
      const keys = mongoErr.keyPattern ? Object.keys(mongoErr.keyPattern) : [];
      if (keys.includes('contractId') && keys.includes('period')) {
        throw new AppError(
          409,
          ERROR_CODES.METER_READING_DUPLICATE,
          'Baseline meter reading already exists for this contract'
        );
      }
      throw new AppError(
        409,
        ERROR_CODES.CONTRACT_ALREADY_ACTIVE,
        'Room already has an active contract'
      );
    }
    if (isStandaloneTransactionError(err)) {
      console.error(
        '[MongoDB] Transactions require MongoDB Atlas or a local Replica Set (Handbook §34).'
      );
    }
    throw err;
  } finally {
    await session.endSession();
  }

  const populatedContract = await ContractModel.findById(createdContractId)
    .populate({
      path: 'roomId',
      select: 'name area status propertyId',
      populate: { path: 'propertyId', select: 'name address' },
    })
    .populate('tenantId', 'fullName email phone isActive')
    .lean();

  if (!populatedContract) {
    throw new AppError(500, ERROR_CODES.INTERNAL_ERROR, 'Failed to load created contract');
  }

  return serializeContract(populatedContract, baselineSummary);
}

/**
 * Workflow 3 — Kết thúc hợp đồng (Handbook V1.1.1 §8.3, §24, §34):
 * Cập nhật Contract -> ENDED + ghi actualEndDate + Room -> AVAILABLE trong cùng transaction.
 * Giữ nguyên ghi chú gốc của hợp đồng (nối thêm ghi chú thanh lý nếu có).
 */
export async function endContract(
  ownerId: string,
  contractId: string,
  input: EndContractInput = {}
) {
  const existing = await ContractModel.findById(contractId).lean();
  if (!existing) {
    throw new AppError(404, ERROR_CODES.CONTRACT_NOT_FOUND, 'Contract not found');
  }

  if (String(existing.ownerId) !== ownerId) {
    throw new AppError(
      403,
      ERROR_CODES.AUTH_FORBIDDEN,
      'You do not have permission to end this contract'
    );
  }

  if (existing.status === 'ENDED') {
    throw new AppError(
      409,
      ERROR_CODES.CONTRACT_ALREADY_ENDED,
      'Contract has already ended'
    );
  }

  const session = await mongoose.startSession();
  const actualEndDate = new Date();

  try {
    await session.withTransaction(async () => {
      const updateSet: Record<string, unknown> = {
        status: 'ENDED',
        actualEndDate,
      };

      if (input.note && input.note.trim().length > 0) {
        updateSet.note = appendTerminationNote(existing.note, input.note);
      }

      const updatedContract = await ContractModel.findOneAndUpdate(
        {
          _id: existing._id,
          ownerId: new mongoose.Types.ObjectId(ownerId),
          status: 'ACTIVE',
        },
        { $set: updateSet },
        { new: true, session }
      );

      if (!updatedContract) {
        throw new AppError(
          409,
          ERROR_CODES.CONTRACT_ALREADY_ENDED,
          'Contract has already ended'
        );
      }

      const updatedRoom = await RoomModel.findByIdAndUpdate(
        updatedContract.roomId,
        { $set: { status: 'AVAILABLE' } },
        { new: true, session }
      );

      if (!updatedRoom) {
        throw new AppError(404, ERROR_CODES.ROOM_NOT_FOUND, 'Associated room not found');
      }
    });
  } catch (err) {
    if (isStandaloneTransactionError(err)) {
      console.error(
        '[MongoDB] Transactions require MongoDB Atlas or a local Replica Set (Handbook §34).'
      );
    }
    throw err;
  } finally {
    await session.endSession();
  }

  return getOwnerContractById(ownerId, contractId);
}

/**
 * Lấy danh sách Contract thuộc phạm vi Owner (GET /api/v1/contracts).
 */
export async function listOwnerContracts(
  ownerId: string,
  query: ListOwnerContractsQuery
) {
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId);
  const filter: Record<string, unknown> = {
    ownerId: ownerObjectId,
  };

  if (query.status) {
    filter.status = query.status;
  }

  if (query.tenantId) {
    filter.tenantId = new mongoose.Types.ObjectId(query.tenantId);
  }

  if (query.propertyId) {
    const property = await PropertyModel.findById(query.propertyId)
      .select('_id ownerId')
      .lean();
    if (!property) {
      throw new AppError(404, ERROR_CODES.PROPERTY_NOT_FOUND, 'Property not found');
    }
    if (String(property.ownerId) !== ownerId) {
      throw new AppError(
        403,
        ERROR_CODES.PROPERTY_FORBIDDEN,
        'You do not have permission to filter by this property'
      );
    }

    const roomsInProperty = await RoomModel.find({ propertyId: property._id })
      .select('_id')
      .lean();
    const roomIds = roomsInProperty.map((r) => r._id);

    if (query.roomId) {
      const requestedRoomId = new mongoose.Types.ObjectId(query.roomId);
      const belongs = roomIds.some((id) => String(id) === String(requestedRoomId));
      if (!belongs) {
        return {
          items: [],
          meta: buildPaginationMeta(query.page, query.limit, 0),
        };
      }
      filter.roomId = requestedRoomId;
    } else {
      filter.roomId = { $in: roomIds };
    }
  } else if (query.roomId) {
    // Kiểm tra ownership nhất quán giống propertyId
    const room = await RoomModel.findById(query.roomId)
      .select('_id propertyId')
      .lean();
    if (!room) {
      throw new AppError(404, ERROR_CODES.ROOM_NOT_FOUND, 'Room not found');
    }
    const property = await PropertyModel.findById(room.propertyId)
      .select('_id ownerId')
      .lean();
    if (!property || String(property.ownerId) !== ownerId) {
      throw new AppError(
        403,
        ERROR_CODES.PROPERTY_FORBIDDEN,
        'You do not have permission to filter by this room'
      );
    }
    filter.roomId = room._id;
  }

  if (query.search && query.search.trim().length > 0) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    // Chỉ tìm trên Property và Tenant thuộc phạm vi Owner (tránh full-scan toàn hệ thống)
    const [ownerProperties, ownerTenantIds] = await Promise.all([
      PropertyModel.find({ ownerId: ownerObjectId }).select('_id').lean(),
      ContractModel.distinct('tenantId', { ownerId: ownerObjectId }),
    ]);

    const ownerPropertyIds = ownerProperties.map((p) => p._id);

    const [matchingRooms, matchingTenants] = await Promise.all([
      ownerPropertyIds.length > 0
        ? RoomModel.find({
            propertyId: { $in: ownerPropertyIds },
            name: regex,
          })
            .select('_id')
            .lean()
        : Promise.resolve([]),
      ownerTenantIds.length > 0
        ? UserModel.find({
            _id: { $in: ownerTenantIds },
            role: 'TENANT',
            $or: [{ fullName: regex }, { email: regex }, { phone: regex }],
          })
            .select('_id')
            .lean()
        : Promise.resolve([]),
    ]);

    filter.$or = [
      { roomId: { $in: matchingRooms.map((r) => r._id) } },
      { tenantId: { $in: matchingTenants.map((t) => t._id) } },
      { note: regex },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [contracts, total] = await Promise.all([
    ContractModel.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .populate({
        path: 'roomId',
        select: 'name area status propertyId',
        populate: { path: 'propertyId', select: 'name address' },
      })
      .populate('tenantId', 'fullName email phone isActive')
      .lean(),
    ContractModel.countDocuments(filter),
  ]);

  return {
    items: contracts.map((c) => serializeContract(c)),
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

/**
 * Chi tiết Contract cho Owner (GET /api/v1/contracts/:id).
 */
export async function getOwnerContractById(ownerId: string, contractId: string) {
  const contract = await ContractModel.findById(contractId)
    .populate({
      path: 'roomId',
      select:
        'name area status rentPrice electricityUnitPrice waterUnitPrice serviceFee propertyId',
      populate: { path: 'propertyId', select: 'name address' },
    })
    .populate('tenantId', 'fullName email phone isActive')
    .lean();

  if (!contract) {
    throw new AppError(404, ERROR_CODES.CONTRACT_NOT_FOUND, 'Contract not found');
  }

  if (String(contract.ownerId) !== ownerId) {
    throw new AppError(
      403,
      ERROR_CODES.AUTH_FORBIDDEN,
      'You do not have permission to view this contract'
    );
  }

  const baselineDoc = await MeterReadingModel.findOne({
    contractId: contract._id,
    readingType: 'BASELINE',
  })
    .select(
      '_id readingType period electricityPrevious electricityCurrent waterPrevious waterCurrent recordedAt'
    )
    .lean();

  const baseline: ContractBaselineSummary | null = baselineDoc
    ? {
        id: String(baselineDoc._id),
        readingType: 'BASELINE',
        period: 'BASELINE',
        electricityPrevious: baselineDoc.electricityPrevious,
        electricityCurrent: baselineDoc.electricityCurrent,
        waterPrevious: baselineDoc.waterPrevious,
        waterCurrent: baselineDoc.waterCurrent,
        recordedAt: baselineDoc.recordedAt,
      }
    : null;

  return serializeContract(contract, baseline);
}

/**
 * Danh sách Contract của Tenant đang đăng nhập (GET /api/v1/tenant/contracts).
 * Tenant luôn xem được cả hợp đồng ACTIVE và lịch sử ENDED theo tenantId từ JWT.
 */
export async function listTenantContracts(
  tenantId: string,
  query: ListTenantContractsQuery
) {
  const filter: Record<string, unknown> = {
    tenantId: new mongoose.Types.ObjectId(tenantId),
  };

  if (query.status) {
    filter.status = query.status;
  }

  const skip = (query.page - 1) * query.limit;

  const [contracts, total] = await Promise.all([
    ContractModel.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .populate({
        path: 'roomId',
        select: 'name area status propertyId',
        populate: { path: 'propertyId', select: 'name address' },
      })
      .populate('ownerId', 'fullName email phone')
      .lean(),
    ContractModel.countDocuments(filter),
  ]);

  return {
    items: contracts.map((c) => serializeContract(c)),
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

/**
 * Reconciliation check giữa Room.status (denormalized) và Contract ACTIVE (nguồn sự thật)
 * theo Handbook V1.1.1 §8.2 & §30 / AI_CONTEXT §4.5.
 */
export async function reconcileOwnerRoomStatuses(
  ownerId: string
): Promise<RoomReconciliationReport> {
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId);
  const properties = await PropertyModel.find({ ownerId: ownerObjectId })
    .select('_id')
    .lean();

  const propertyIds = properties.map((p) => p._id);
  const [rooms, activeContracts] = await Promise.all([
    RoomModel.find({ propertyId: { $in: propertyIds } })
      .select('_id name propertyId status')
      .lean(),
    ContractModel.find({ ownerId: ownerObjectId, status: 'ACTIVE' })
      .select('_id roomId')
      .lean(),
  ]);

  const activeByRoomId = new Map<string, string>();
  for (const contract of activeContracts) {
    activeByRoomId.set(String(contract.roomId), String(contract._id));
  }

  const mismatches: RoomStatusMismatch[] = [];
  for (const room of rooms) {
    const activeContractId = activeByRoomId.get(String(room._id)) ?? null;
    const expectedRoomStatus: 'AVAILABLE' | 'OCCUPIED' = activeContractId
      ? 'OCCUPIED'
      : 'AVAILABLE';

    if (room.status !== expectedRoomStatus) {
      mismatches.push({
        roomId: String(room._id),
        roomName: room.name,
        propertyId: String(room.propertyId),
        actualRoomStatus: room.status,
        expectedRoomStatus,
        activeContractId,
      });
    }
  }

  return {
    ownerId,
    checkedRooms: rooms.length,
    activeContracts: activeContracts.length,
    isConsistent: mismatches.length === 0,
    mismatches,
  };
}
