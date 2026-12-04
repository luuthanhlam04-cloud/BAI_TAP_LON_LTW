import mongoose from 'mongoose';

export type ContractStatus = 'ACTIVE' | 'ENDED';

export interface CreateContractBaselineInput {
  electricityCurrent: number;
  waterCurrent: number;
}

export interface CreateContractInput {
  roomId: string;
  tenantId: string;
  startDate: string;
  expectedEndDate?: string;
  depositAmount: number;
  baseline: CreateContractBaselineInput;
  note?: string;
}

export interface EndContractInput {
  note?: string;
}

export interface ListOwnerContractsQuery {
  page: number;
  limit: number;
  status?: ContractStatus;
  roomId?: string;
  tenantId?: string;
  propertyId?: string;
  search?: string;
}

export interface ListTenantContractsQuery {
  page: number;
  limit: number;
  status?: ContractStatus;
}

export interface ContractBaselineSummary {
  id: string;
  readingType: 'BASELINE';
  period: 'BASELINE';
  electricityPrevious: number;
  electricityCurrent: number;
  waterPrevious: number;
  waterCurrent: number;
  recordedAt: Date;
}

export interface RoomStatusMismatch {
  roomId: string;
  roomName: string;
  propertyId: string;
  actualRoomStatus: 'AVAILABLE' | 'OCCUPIED';
  expectedRoomStatus: 'AVAILABLE' | 'OCCUPIED';
  activeContractId: string | null;
}

export interface RoomReconciliationReport {
  ownerId: string;
  checkedRooms: number;
  activeContracts: number;
  isConsistent: boolean;
  mismatches: RoomStatusMismatch[];
}

export interface PopulatedRoomRef {
  _id: mongoose.Types.ObjectId;
  name: string;
  area: number;
  status: 'AVAILABLE' | 'OCCUPIED';
  propertyId:
    | mongoose.Types.ObjectId
    | {
        _id: mongoose.Types.ObjectId;
        name: string;
        address: string;
      };
}

export interface PopulatedUserRef {
  _id: mongoose.Types.ObjectId;
  fullName: string;
  email: string;
  phone: string;
  isActive?: boolean;
}
