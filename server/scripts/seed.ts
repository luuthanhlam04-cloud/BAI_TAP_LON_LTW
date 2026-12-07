import bcrypt from 'bcrypt';
import { connectDatabase, disconnectDatabase } from '../src/config/database';
import { env } from '../src/config/env';
import { UserModel } from '../src/modules/users/user.model';
import { PropertyModel } from '../src/modules/properties/property.model';
import { RoomModel } from '../src/modules/rooms/room.model';
import { ContractModel } from '../src/modules/contracts/contract.model';
import { MeterReadingModel } from '../src/modules/meter-readings/meterReading.model';
import { reconcileOwnerRoomStatuses } from '../src/modules/contracts/contract.service';
import { parseBusinessDate } from '../src/utils/date';

const BCRYPT_ROUNDS = 10;

async function upsertDemoUser(params: {
  email: string;
  fullName: string;
  phone: string;
  password: string;
  role: 'OWNER' | 'TENANT';
  mustChangePassword?: boolean;
}) {
  const existing = await UserModel.findOne({ email: params.email });
  if (existing) {
    return existing;
  }
  const passwordHash = await bcrypt.hash(params.password, BCRYPT_ROUNDS);
  return UserModel.create({
    fullName: params.fullName,
    email: params.email,
    phone: params.phone,
    passwordHash,
    role: params.role,
    isActive: true,
    mustChangePassword: params.mustChangePassword ?? false,
  });
}

async function ensureBaseline(params: {
  roomId: typeof RoomModel.prototype._id;
  contractId: typeof ContractModel.prototype._id;
  electricityCurrent: number;
  waterCurrent: number;
  recordedBy: typeof UserModel.prototype._id;
  recordedAt: Date;
}) {
  const existing = await MeterReadingModel.findOne({
    contractId: params.contractId,
    period: 'BASELINE',
  });
  if (existing) return existing;

  return MeterReadingModel.create({
    roomId: params.roomId,
    contractId: params.contractId,
    readingType: 'BASELINE',
    period: 'BASELINE',
    electricityPrevious: 0,
    electricityCurrent: params.electricityCurrent,
    waterPrevious: 0,
    waterCurrent: params.waterCurrent,
    recordedBy: params.recordedBy,
    recordedAt: params.recordedAt,
  });
}

async function seed() {
  await connectDatabase(env.MONGODB_URI);
  console.log('[Seed] Connected to MongoDB');

  // 1. Demo accounts (Handbook §56 — non-real demo data)
  const owner = await upsertDemoUser({
    email: 'owner@example.com',
    fullName: 'Nguyễn Văn Chủ Trọ (Demo)',
    phone: '0901000001',
    password: 'Owner@123456',
    role: 'OWNER',
  });

  const otherOwner = await upsertDemoUser({
    email: 'owner2@example.com',
    fullName: 'Trần Thị Chủ Nhà 2 (Demo)',
    phone: '0901000002',
    password: 'Owner@123456',
    role: 'OWNER',
  });

  const tenant1 = await upsertDemoUser({
    email: 'tenant@example.com',
    fullName: 'Lê Minh Người Thuê (Demo)',
    phone: '0902000001',
    password: 'Tenant@123456',
    role: 'TENANT',
    mustChangePassword: false,
  });

  const tenant2 = await upsertDemoUser({
    email: 'tenant2@example.com',
    fullName: 'Phạm Thu Hà (Demo)',
    phone: '0902000002',
    password: 'Tenant@123456',
    role: 'TENANT',
    mustChangePassword: false,
  });

  // 2. Demo properties
  let property = await PropertyModel.findOne({
    ownerId: owner._id,
    name: 'Nhà trọ Bình An - Cơ sở 1',
  });
  if (!property) {
    property = await PropertyModel.create({
      ownerId: owner._id,
      name: 'Nhà trọ Bình An - Cơ sở 1',
      address: '123 Đường Cầu Giấy, Quận Cầu Giấy, Hà Nội',
      description: 'Khu nhà trọ an ninh, giờ giấc tự do, gần trường đại học.',
      images: [],
      isActive: true,
    });
  }

  let otherProperty = await PropertyModel.findOne({
    ownerId: otherOwner._id,
    name: 'Nhà trọ Hoàng Mai',
  });
  if (!otherProperty) {
    otherProperty = await PropertyModel.create({
      ownerId: otherOwner._id,
      name: 'Nhà trọ Hoàng Mai',
      address: '45 Đường Giải Phóng, Quận Hoàng Mai, Hà Nội',
      description: 'Cơ sở thuộc chủ nhà khác (dùng để kiểm thử phân quyền 403).',
      images: [],
      isActive: true,
    });
  }

  // 3. Demo rooms (luôn khởi tạo AVAILABLE trước, chỉ chuyển OCCUPIED khi có ACTIVE Contract)
  const ensureRoom = async (data: {
    propertyId: typeof property._id;
    name: string;
    area: number;
    rentPrice: number;
    electricityUnitPrice: number;
    waterUnitPrice: number;
    serviceFee: number;
    description: string;
  }) => {
    const existing = await RoomModel.findOne({
      propertyId: data.propertyId,
      name: data.name,
    });
    if (existing) return existing;
    return RoomModel.create({ ...data, status: 'AVAILABLE', images: [] });
  };

  const roomP101 = await ensureRoom({
    propertyId: property._id,
    name: 'P101',
    area: 22,
    rentPrice: 3200000,
    electricityUnitPrice: 3500,
    waterUnitPrice: 25000,
    serviceFee: 150000,
    description: 'Phòng tầng 1, có điều hòa, nóng lạnh, ban công thoáng.',
  });

  const roomP102 = await ensureRoom({
    propertyId: property._id,
    name: 'P102',
    area: 20,
    rentPrice: 2900000,
    electricityUnitPrice: 3500,
    waterUnitPrice: 25000,
    serviceFee: 150000,
    description:
      'Phòng tầng 1, từng có hợp đồng cũ đã kết thúc, hiện sẵn sàng cho thuê lại.',
  });

  await ensureRoom({
    propertyId: property._id,
    name: 'P201',
    area: 25,
    rentPrice: 3600000,
    electricityUnitPrice: 3500,
    waterUnitPrice: 25000,
    serviceFee: 150000,
    description: 'Phòng tầng 2 rộng rãi, đầy đủ nội thất cơ bản.',
  });

  await ensureRoom({
    propertyId: otherProperty._id,
    name: 'HM101',
    area: 18,
    rentPrice: 2500000,
    electricityUnitPrice: 3800,
    waterUnitPrice: 28000,
    serviceFee: 100000,
    description: 'Phòng thuộc Owner 2.',
  });

  // 4. Demo ACTIVE Contract + BASELINE for P101
  let activeContract = await ContractModel.findOne({
    roomId: roomP101._id,
    status: 'ACTIVE',
  });
  if (!activeContract) {
    activeContract = await ContractModel.create({
      roomId: roomP101._id,
      tenantId: tenant1._id,
      ownerId: owner._id,
      startDate: parseBusinessDate('2026-10-01'),
      expectedEndDate: parseBusinessDate('2027-10-01'),
      rentPrice: roomP101.rentPrice,
      electricityUnitPrice: roomP101.electricityUnitPrice,
      waterUnitPrice: roomP101.waterUnitPrice,
      serviceFee: roomP101.serviceFee,
      depositAmount: 3200000,
      status: 'ACTIVE',
      note: 'Hợp đồng mẫu đang hiệu lực',
    });
  }

  const p101Baseline = await ensureBaseline({
    roomId: roomP101._id,
    contractId: activeContract._id,
    electricityCurrent: 1200,
    waterCurrent: 80,
    recordedBy: owner._id,
    recordedAt: parseBusinessDate('2026-10-01'),
  });

  if (
    String(activeContract.ownerId) === String(owner._id) &&
    String(activeContract.tenantId) === String(tenant1._id) &&
    activeContract.startDate.getTime() === parseBusinessDate('2026-10-01').getTime()
  ) {
    const recordedAt = parseBusinessDate('2026-10-31');
    await MeterReadingModel.updateOne(
      { contractId: activeContract._id, period: '2026-10' },
      {
        $setOnInsert: {
          roomId: roomP101._id,
          readingType: 'MONTHLY',
          electricityPrevious: p101Baseline.electricityCurrent,
          electricityCurrent: p101Baseline.electricityCurrent + 40,
          waterPrevious: p101Baseline.waterCurrent,
          waterCurrent: p101Baseline.waterCurrent + 4,
          recordedBy: owner._id,
          recordedAt,
          createdAt: recordedAt,
          updatedAt: recordedAt,
        },
      },
      { upsert: true, timestamps: false },
    );
  }

  await RoomModel.findByIdAndUpdate(roomP101._id, { $set: { status: 'OCCUPIED' } });

  // 5. Demo ENDED Contract + BASELINE for P102 (lịch sử hợp đồng)
  let endedContract = await ContractModel.findOne({
    roomId: roomP102._id,
    status: 'ENDED',
  });
  if (!endedContract) {
    endedContract = await ContractModel.create({
      roomId: roomP102._id,
      tenantId: tenant2._id,
      ownerId: owner._id,
      startDate: parseBusinessDate('2026-01-01'),
      expectedEndDate: parseBusinessDate('2026-09-01'),
      actualEndDate: parseBusinessDate('2026-08-31'),
      rentPrice: 2700000,
      electricityUnitPrice: 3500,
      waterUnitPrice: 22000,
      serviceFee: 120000,
      depositAmount: 2700000,
      status: 'ENDED',
      note: 'Hợp đồng cũ đã thanh lý đúng hạn',
    });
  }

  await ensureBaseline({
    roomId: roomP102._id,
    contractId: endedContract._id,
    electricityCurrent: 540,
    waterCurrent: 40,
    recordedBy: owner._id,
    recordedAt: parseBusinessDate('2026-01-01'),
  });

  // 6. Verify Room <-> Contract reconciliation for ALL demo owners
  const [ownerReport, otherOwnerReport] = await Promise.all([
    reconcileOwnerRoomStatuses(String(owner._id)),
    reconcileOwnerRoomStatuses(String(otherOwner._id)),
  ]);

  console.log('[Seed] Reconciliation owner 1:', JSON.stringify(ownerReport));
  console.log('[Seed] Reconciliation owner 2:', JSON.stringify(otherOwnerReport));

  if (!ownerReport.isConsistent || !otherOwnerReport.isConsistent) {
    throw new Error('Seed reconciliation failed: Room.status does not match Contract ACTIVE');
  }

  console.log('[Seed] Done! Demo credentials:');
  console.log('  Owner : owner@example.com / Owner@123456');
  console.log('  Tenant: tenant@example.com / Tenant@123456');
}

seed()
  .catch((err) => {
    console.error('[Seed] Error:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
