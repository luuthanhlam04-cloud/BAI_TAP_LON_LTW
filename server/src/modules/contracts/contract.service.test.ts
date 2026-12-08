import { describe, it, expect, vi, beforeEach } from 'vitest';
import mongoose from 'mongoose';
import { AppError } from '../../utils/AppError';
import { ERROR_CODES } from '../../utils/errorCodes';
import { PropertyModel } from '../properties/property.model';
import { RoomModel } from '../rooms/room.model';
import { UserModel } from '../users/user.model';
import { MeterReadingModel } from '../meter-readings/meterReading.model';
import { ContractModel } from './contract.model';
import {
  createContract,
  endContract,
  getOwnerContractById,
  listOwnerContracts,
  listTenantContracts,
  reconcileOwnerRoomStatuses,
} from './contract.service';

const OWNER_ID = '507f1f77bcf86cd799439001';
const OTHER_OWNER_ID = '507f1f77bcf86cd799439002';
const TENANT_ID = '507f1f77bcf86cd799439003';
const PROPERTY_ID = '507f1f77bcf86cd799439004';
const ROOM_ID = '507f1f77bcf86cd799439005';
const CONTRACT_ID = '507f1f77bcf86cd799439006';
const BASELINE_ID = '507f1f77bcf86cd799439007';

function mockChain<T>(resolvedValue: T) {
  const chain: Record<string, unknown> = {};
  chain.select = vi.fn(() => chain);
  chain.populate = vi.fn(() => chain);
  chain.sort = vi.fn(() => chain);
  chain.skip = vi.fn(() => chain);
  chain.limit = vi.fn(() => chain);
  chain.session = vi.fn(() => Promise.resolve(resolvedValue));
  chain.lean = vi.fn(() => Promise.resolve(resolvedValue));
  return chain;
}

describe('Contract Service Business Rules (Handbook §8.3, §23, §24, §34, §50.3)', () => {
  const mockSession = {
    withTransaction: vi.fn(async (cb: () => Promise<void>) => cb()),
    endSession: vi.fn(async () => undefined),
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    mockSession.withTransaction = vi.fn(async (cb: () => Promise<void>) => cb());
    mockSession.endSession = vi.fn(async () => undefined);
    vi.spyOn(mongoose, 'startSession').mockResolvedValue(
      mockSession as unknown as mongoose.ClientSession
    );
  });

  it('creates Contract ACTIVE + snapshots Room prices + creates BASELINE + sets Room OCCUPIED in one transaction', async () => {
    const roomDoc = {
      _id: new mongoose.Types.ObjectId(ROOM_ID),
      propertyId: new mongoose.Types.ObjectId(PROPERTY_ID),
      name: 'P101',
      area: 22,
      rentPrice: 3200000,
      electricityUnitPrice: 3500,
      waterUnitPrice: 25000,
      serviceFee: 150000,
      status: 'AVAILABLE' as const,
    };

    let roomFindCalls = 0;
    vi.spyOn(RoomModel, 'findById').mockImplementation((() => {
      roomFindCalls += 1;
      return mockChain(roomDoc);
    }) as never);

    vi.spyOn(PropertyModel, 'findById').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(PROPERTY_ID),
        ownerId: new mongoose.Types.ObjectId(OWNER_ID),
        name: 'Nhà trọ Bình An',
        isActive: true,
      }) as never
    );

    vi.spyOn(ContractModel, 'findOne').mockReturnValue(mockChain(null) as never);

    vi.spyOn(UserModel, 'findById').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(TENANT_ID),
        fullName: 'Lê Minh',
        email: 'tenant@example.com',
        phone: '0902000001',
        role: 'TENANT',
        isActive: true,
      }) as never
    );

    const createContractSpy = vi.spyOn(ContractModel, 'create').mockResolvedValue([
      {
        _id: new mongoose.Types.ObjectId(CONTRACT_ID),
        roomId: roomDoc._id,
        tenantId: new mongoose.Types.ObjectId(TENANT_ID),
        ownerId: new mongoose.Types.ObjectId(OWNER_ID),
        rentPrice: 3200000,
        electricityUnitPrice: 3500,
        waterUnitPrice: 25000,
        serviceFee: 150000,
        depositAmount: 3200000,
        status: 'ACTIVE',
      },
    ] as never);

    const createBaselineSpy = vi.spyOn(MeterReadingModel, 'create').mockResolvedValue([
      {
        _id: new mongoose.Types.ObjectId(BASELINE_ID),
        roomId: roomDoc._id,
        contractId: new mongoose.Types.ObjectId(CONTRACT_ID),
        readingType: 'BASELINE',
        period: 'BASELINE',
        electricityPrevious: 0,
        electricityCurrent: 1250,
        waterPrevious: 0,
        waterCurrent: 86,
        recordedAt: new Date(),
      },
    ] as never);

    const updateRoomSpy = vi
      .spyOn(RoomModel, 'findOneAndUpdate')
      .mockResolvedValue({ ...roomDoc, status: 'OCCUPIED' } as never);

    vi.spyOn(ContractModel, 'findById').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(CONTRACT_ID),
        roomId: { _id: roomDoc._id, name: 'P101', area: 22, status: 'OCCUPIED' },
        tenantId: {
          _id: new mongoose.Types.ObjectId(TENANT_ID),
          fullName: 'Lê Minh',
          email: 'tenant@example.com',
          phone: '0902000001',
        },
        ownerId: new mongoose.Types.ObjectId(OWNER_ID),
        rentPrice: 3200000,
        electricityUnitPrice: 3500,
        waterUnitPrice: 25000,
        serviceFee: 150000,
        depositAmount: 3200000,
        status: 'ACTIVE',
      }) as never
    );

    const result = await createContract(OWNER_ID, {
      roomId: ROOM_ID,
      tenantId: TENANT_ID,
      startDate: '2026-12-01',
      expectedEndDate: '2027-12-01',
      depositAmount: 3200000,
      baseline: {
        electricityCurrent: 1250,
        waterCurrent: 86,
      },
      note: 'Hợp đồng mới',
    });

    expect(mockSession.withTransaction).toHaveBeenCalledTimes(1);
    expect(mockSession.endSession).toHaveBeenCalledTimes(1);
    expect(roomFindCalls).toBe(1);

    const createdPayload = (
      createContractSpy.mock.calls[0][0] as unknown as Array<Record<string, unknown>>
    )[0];
    expect(createdPayload.rentPrice).toBe(3200000);
    expect(createdPayload.electricityUnitPrice).toBe(3500);
    expect(createdPayload.waterUnitPrice).toBe(25000);
    expect(createdPayload.serviceFee).toBe(150000);
    expect(createdPayload.status).toBe('ACTIVE');

    const baselinePayload = (
      createBaselineSpy.mock.calls[0][0] as unknown as Array<Record<string, unknown>>
    )[0];
    expect(baselinePayload.readingType).toBe('BASELINE');
    expect(baselinePayload.period).toBe('BASELINE');
    expect(baselinePayload.electricityPrevious).toBe(0);
    expect(baselinePayload.electricityCurrent).toBe(1250);
    expect(baselinePayload.waterPrevious).toBe(0);
    expect(baselinePayload.waterCurrent).toBe(86);

    expect(updateRoomSpy).toHaveBeenCalledWith(
      { _id: roomDoc._id, status: 'AVAILABLE' },
      { $set: { status: 'OCCUPIED' } },
      expect.objectContaining({ returnDocument: 'after', session: mockSession })
    );

    expect(result.id).toBe(CONTRACT_ID);
    expect((result.baseline as { electricityCurrent: number }).electricityCurrent).toBe(1250);
  });

  it('rejects creating contract for inactive Property with 409 ROOM_NOT_AVAILABLE', async () => {
    vi.spyOn(RoomModel, 'findById').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(ROOM_ID),
        propertyId: new mongoose.Types.ObjectId(PROPERTY_ID),
        status: 'AVAILABLE',
      }) as never
    );
    vi.spyOn(PropertyModel, 'findById').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(PROPERTY_ID),
        ownerId: new mongoose.Types.ObjectId(OWNER_ID),
        isActive: false,
      }) as never
    );

    await expect(
      createContract(OWNER_ID, {
        roomId: ROOM_ID,
        tenantId: TENANT_ID,
        startDate: '2026-12-01',
        depositAmount: 3000000,
        baseline: { electricityCurrent: 100, waterCurrent: 10 },
      })
    ).rejects.toMatchObject({
      status: 409,
      code: ERROR_CODES.ROOM_NOT_AVAILABLE,
    });
  });

  it('rejects creating contract for deactivated tenant inside transaction with 403 USER_INACTIVE', async () => {
    vi.spyOn(RoomModel, 'findById').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(ROOM_ID),
        propertyId: new mongoose.Types.ObjectId(PROPERTY_ID),
        rentPrice: 3000000,
        electricityUnitPrice: 3500,
        waterUnitPrice: 25000,
        serviceFee: 100000,
        status: 'AVAILABLE',
      }) as never
    );
    vi.spyOn(PropertyModel, 'findById').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(PROPERTY_ID),
        ownerId: new mongoose.Types.ObjectId(OWNER_ID),
        isActive: true,
      }) as never
    );
    vi.spyOn(ContractModel, 'findOne').mockReturnValue(mockChain(null) as never);
    vi.spyOn(UserModel, 'findById').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(TENANT_ID),
        role: 'TENANT',
        isActive: false,
      }) as never
    );

    await expect(
      createContract(OWNER_ID, {
        roomId: ROOM_ID,
        tenantId: TENANT_ID,
        startDate: '2026-12-01',
        depositAmount: 3000000,
        baseline: { electricityCurrent: 100, waterCurrent: 10 },
      })
    ).rejects.toMatchObject({
      status: 403,
      code: ERROR_CODES.USER_INACTIVE,
    });
  });

  it('rejects creating contract for OCCUPIED room with 409', async () => {
    vi.spyOn(RoomModel, 'findById').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(ROOM_ID),
        propertyId: new mongoose.Types.ObjectId(PROPERTY_ID),
        status: 'OCCUPIED',
      }) as never
    );
    vi.spyOn(PropertyModel, 'findById').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(PROPERTY_ID),
        ownerId: new mongoose.Types.ObjectId(OWNER_ID),
        isActive: true,
      }) as never
    );

    await expect(
      createContract(OWNER_ID, {
        roomId: ROOM_ID,
        tenantId: TENANT_ID,
        startDate: '2026-12-01',
        depositAmount: 3000000,
        baseline: { electricityCurrent: 100, waterCurrent: 10 },
      })
    ).rejects.toMatchObject({
      status: 409,
      code: ERROR_CODES.ROOM_ALREADY_OCCUPIED,
    });
  });

  it('rejects creating contract for property owned by another Owner with 403', async () => {
    vi.spyOn(RoomModel, 'findById').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(ROOM_ID),
        propertyId: new mongoose.Types.ObjectId(PROPERTY_ID),
        status: 'AVAILABLE',
      }) as never
    );
    vi.spyOn(PropertyModel, 'findById').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(PROPERTY_ID),
        ownerId: new mongoose.Types.ObjectId(OTHER_OWNER_ID),
        isActive: true,
      }) as never
    );

    await expect(
      createContract(OWNER_ID, {
        roomId: ROOM_ID,
        tenantId: TENANT_ID,
        startDate: '2026-12-01',
        depositAmount: 3000000,
        baseline: { electricityCurrent: 100, waterCurrent: 10 },
      })
    ).rejects.toMatchObject({
      status: 403,
      code: ERROR_CODES.PROPERTY_FORBIDDEN,
    });
  });

  it('rejects non-existent tenant with 404 USER_NOT_FOUND', async () => {
    vi.spyOn(RoomModel, 'findById').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(ROOM_ID),
        propertyId: new mongoose.Types.ObjectId(PROPERTY_ID),
        status: 'AVAILABLE',
      }) as never
    );
    vi.spyOn(PropertyModel, 'findById').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(PROPERTY_ID),
        ownerId: new mongoose.Types.ObjectId(OWNER_ID),
        isActive: true,
      }) as never
    );
    vi.spyOn(ContractModel, 'findOne').mockReturnValue(mockChain(null) as never);
    vi.spyOn(UserModel, 'findById').mockReturnValue(mockChain(null) as never);

    await expect(
      createContract(OWNER_ID, {
        roomId: ROOM_ID,
        tenantId: TENANT_ID,
        startDate: '2026-12-01',
        depositAmount: 3000000,
        baseline: { electricityCurrent: 100, waterCurrent: 10 },
      })
    ).rejects.toMatchObject({
      status: 404,
      code: ERROR_CODES.USER_NOT_FOUND,
    });
  });

  it('maps concurrent partial unique index E11000 error to 409 CONTRACT_ALREADY_ACTIVE', async () => {
    const roomDoc = {
      _id: new mongoose.Types.ObjectId(ROOM_ID),
      propertyId: new mongoose.Types.ObjectId(PROPERTY_ID),
      rentPrice: 3000000,
      electricityUnitPrice: 3500,
      waterUnitPrice: 25000,
      serviceFee: 100000,
      status: 'AVAILABLE' as const,
    };

    vi.spyOn(RoomModel, 'findById').mockReturnValue(mockChain(roomDoc) as never);
    vi.spyOn(PropertyModel, 'findById').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(PROPERTY_ID),
        ownerId: new mongoose.Types.ObjectId(OWNER_ID),
        isActive: true,
      }) as never
    );
    vi.spyOn(ContractModel, 'findOne').mockReturnValue(mockChain(null) as never);
    vi.spyOn(UserModel, 'findById').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(TENANT_ID),
        role: 'TENANT',
        isActive: true,
      }) as never
    );

    const dupErr = Object.assign(new Error('E11000 duplicate key'), {
      code: 11000,
      keyPattern: { roomId: 1 },
    });
    vi.spyOn(ContractModel, 'create').mockRejectedValue(dupErr);

    await expect(
      createContract(OWNER_ID, {
        roomId: ROOM_ID,
        tenantId: TENANT_ID,
        startDate: '2026-12-01',
        depositAmount: 3000000,
        baseline: { electricityCurrent: 100, waterCurrent: 10 },
      })
    ).rejects.toMatchObject({
      status: 409,
      code: ERROR_CODES.CONTRACT_ALREADY_ACTIVE,
    });

    expect(mockSession.endSession).toHaveBeenCalledTimes(1);
  });

  it('ends an ACTIVE contract, preserves original note by appending termination note, and sets Room AVAILABLE', async () => {
    const activeDoc = {
      _id: new mongoose.Types.ObjectId(CONTRACT_ID),
      roomId: new mongoose.Types.ObjectId(ROOM_ID),
      ownerId: new mongoose.Types.ObjectId(OWNER_ID),
      tenantId: new mongoose.Types.ObjectId(TENANT_ID),
      status: 'ACTIVE' as const,
      note: 'Bàn giao điều hòa và khóa cổng',
    };

    const endedDoc = {
      ...activeDoc,
      status: 'ENDED' as const,
      actualEndDate: new Date(),
      note: 'Bàn giao điều hòa và khóa cổng\n[Kết thúc hợp đồng]: Đã hoàn cọc đầy đủ',
    };

    let findByIdCalls = 0;
    vi.spyOn(ContractModel, 'findById').mockImplementation((() => {
      findByIdCalls += 1;
      return mockChain(findByIdCalls === 1 ? activeDoc : endedDoc);
    }) as never);

    const contractUpdateSpy = vi
      .spyOn(ContractModel, 'findOneAndUpdate')
      .mockResolvedValue(endedDoc as never);
    const roomUpdateSpy = vi
      .spyOn(RoomModel, 'findByIdAndUpdate')
      .mockResolvedValue({ _id: activeDoc.roomId, status: 'AVAILABLE' } as never);
    vi.spyOn(MeterReadingModel, 'findOne').mockReturnValue(mockChain(null) as never);

    const result = await endContract(OWNER_ID, CONTRACT_ID, {
      note: 'Đã hoàn cọc đầy đủ',
    });

    expect(mockSession.withTransaction).toHaveBeenCalledTimes(1);
    const updateArg = contractUpdateSpy.mock.calls[0][1] as {
      $set: { note: string; status: string };
    };
    expect(updateArg.$set.note).toBe(
      'Bàn giao điều hòa và khóa cổng\n[Kết thúc hợp đồng]: Đã hoàn cọc đầy đủ'
    );
    expect(roomUpdateSpy).toHaveBeenCalledWith(
      activeDoc.roomId,
      { $set: { status: 'AVAILABLE' } },
      expect.objectContaining({ returnDocument: 'after', session: mockSession })
    );
    expect(result.status).toBe('ENDED');
  });

  it('rejects ending a contract that is already ENDED with 409', async () => {
    vi.spyOn(ContractModel, 'findById').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(CONTRACT_ID),
        ownerId: new mongoose.Types.ObjectId(OWNER_ID),
        status: 'ENDED',
      }) as never
    );

    await expect(endContract(OWNER_ID, CONTRACT_ID)).rejects.toMatchObject({
      status: 409,
      code: ERROR_CODES.CONTRACT_ALREADY_ENDED,
    });
  });

  it('rejects another owner viewing a contract with 403', async () => {
    vi.spyOn(ContractModel, 'findById').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(CONTRACT_ID),
        ownerId: new mongoose.Types.ObjectId(OTHER_OWNER_ID),
        status: 'ACTIVE',
      }) as never
    );

    await expect(getOwnerContractById(OWNER_ID, CONTRACT_ID)).rejects.toBeInstanceOf(AppError);
    await expect(getOwnerContractById(OWNER_ID, CONTRACT_ID)).rejects.toMatchObject({
      status: 403,
      code: ERROR_CODES.AUTH_FORBIDDEN,
    });
  });

  it('rejects filtering listOwnerContracts by roomId owned by another Owner with 403', async () => {
    vi.spyOn(RoomModel, 'findById').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(ROOM_ID),
        propertyId: new mongoose.Types.ObjectId(PROPERTY_ID),
      }) as never
    );
    vi.spyOn(PropertyModel, 'findById').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(PROPERTY_ID),
        ownerId: new mongoose.Types.ObjectId(OTHER_OWNER_ID),
      }) as never
    );

    await expect(
      listOwnerContracts(OWNER_ID, { page: 1, limit: 10, roomId: ROOM_ID })
    ).rejects.toMatchObject({
      status: 403,
      code: ERROR_CODES.PROPERTY_FORBIDDEN,
    });
  });

  it('scopes search in listOwnerContracts strictly to Owner properties and tenants', async () => {
    const propId = new mongoose.Types.ObjectId(PROPERTY_ID);
    const tenantObjId = new mongoose.Types.ObjectId(TENANT_ID);
    vi.spyOn(PropertyModel, 'find').mockReturnValue(mockChain([{ _id: propId }]) as never);
    vi.spyOn(ContractModel, 'distinct').mockResolvedValue([tenantObjId] as never);

    const roomFindSpy = vi.spyOn(RoomModel, 'find').mockReturnValue(mockChain([]) as never);
    const userFindSpy = vi.spyOn(UserModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(ContractModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(ContractModel, 'countDocuments').mockResolvedValue(0);

    await listOwnerContracts(OWNER_ID, { page: 1, limit: 10, search: 'P101' });

    const roomQuery = roomFindSpy.mock.calls[0][0] as { propertyId: { $in: unknown[] } };
    expect(roomQuery.propertyId.$in).toEqual([propId]);

    const userQuery = userFindSpy.mock.calls[0][0] as { _id: { $in: unknown[] } };
    expect(userQuery._id.$in).toEqual([tenantObjId]);
  });

  it('scopes tenant contracts strictly by JWT tenantId', async () => {
    const findSpy = vi.spyOn(ContractModel, 'find').mockReturnValue(
      mockChain([
        {
          _id: new mongoose.Types.ObjectId(CONTRACT_ID),
          tenantId: new mongoose.Types.ObjectId(TENANT_ID),
          status: 'ENDED',
        },
      ]) as never
    );
    vi.spyOn(ContractModel, 'countDocuments').mockResolvedValue(1);

    const result = await listTenantContracts(TENANT_ID, { page: 1, limit: 10 });

    const passedFilter = findSpy.mock.calls[0][0] as { tenantId: mongoose.Types.ObjectId };
    expect(String(passedFilter.tenantId)).toBe(TENANT_ID);
    expect(result.items).toHaveLength(1);
    expect(result.meta.total).toBe(1);
  });

  it('reconciles Room.status against Contract ACTIVE and reports mismatches, orphans, and duplicates', async () => {
    const room1Id = new mongoose.Types.ObjectId();
    const room2Id = new mongoose.Types.ObjectId();
    const orphanRoomId = new mongoose.Types.ObjectId();
    const propId = new mongoose.Types.ObjectId(PROPERTY_ID);
    const activeContractId1 = new mongoose.Types.ObjectId(CONTRACT_ID);
    const activeContractId2 = new mongoose.Types.ObjectId();
    const orphanContractId = new mongoose.Types.ObjectId();
    const ownerObjId = new mongoose.Types.ObjectId(OWNER_ID);

    vi.spyOn(PropertyModel, 'find').mockReturnValue(
      mockChain([{ _id: propId }]) as never
    );
    vi.spyOn(RoomModel, 'find').mockReturnValue(
      mockChain([
        { _id: room1Id, name: 'P101', propertyId: propId, status: 'AVAILABLE' },
        { _id: room2Id, name: 'P102', propertyId: propId, status: 'OCCUPIED' },
      ]) as never
    );
    vi.spyOn(ContractModel, 'find').mockReturnValue(
      mockChain([
        { _id: activeContractId1, roomId: room1Id, ownerId: ownerObjId },
        { _id: activeContractId2, roomId: room1Id, ownerId: ownerObjId }, // duplicate ACTIVE!
        { _id: orphanContractId, roomId: orphanRoomId, ownerId: ownerObjId }, // orphan ACTIVE!
      ]) as never
    );

    const report = await reconcileOwnerRoomStatuses(OWNER_ID);

    expect(report.isConsistent).toBe(false);
    expect(report.checkedRooms).toBe(2);
    expect(report.activeContracts).toBe(3);
    expect(report.mismatches).toHaveLength(2);
    expect(report.duplicateActiveRoomIds).toEqual([String(room1Id)]);
    expect(report.orphanActiveContractIds).toEqual([String(orphanContractId)]);
    expect(report.mismatches[0]).toMatchObject({
      roomName: 'P101',
      actualRoomStatus: 'AVAILABLE',
      expectedRoomStatus: 'OCCUPIED',
      activeContractId: String(activeContractId1),
    });
    expect(report.mismatches[1]).toMatchObject({
      roomName: 'P102',
      actualRoomStatus: 'OCCUPIED',
      expectedRoomStatus: 'AVAILABLE',
      activeContractId: null,
    });
  });
});
