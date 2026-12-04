import type { PropertyRef, RoomStatus, TenantSummary } from './room';

export type ContractStatus = 'ACTIVE' | 'ENDED';

export interface ContractRoomRef {
  _id: string;
  name: string;
  area: number;
  status: RoomStatus;
  rentPrice?: number;
  electricityUnitPrice?: number;
  waterUnitPrice?: number;
  serviceFee?: number;
  propertyId: string | PropertyRef;
}

export interface ContractBaseline {
  id: string;
  readingType: 'BASELINE';
  period: 'BASELINE';
  electricityPrevious: number;
  electricityCurrent: number;
  waterPrevious: number;
  waterCurrent: number;
  recordedAt: string;
}

export interface Contract {
  id: string;
  _id: string;
  roomId: string | ContractRoomRef;
  tenantId: string | TenantSummary;
  ownerId: string | TenantSummary;
  startDate: string;
  expectedEndDate?: string;
  actualEndDate?: string;
  rentPrice: number;
  electricityUnitPrice: number;
  waterUnitPrice: number;
  serviceFee: number;
  depositAmount: number;
  status: ContractStatus;
  note?: string;
  baseline?: ContractBaseline | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateContractPayload {
  roomId: string;
  tenantId: string;
  startDate: string;
  expectedEndDate?: string;
  depositAmount: number;
  baseline: {
    electricityCurrent: number;
    waterCurrent: number;
  };
  note?: string;
}

export interface EndContractPayload {
  note?: string;
}

export interface ContractListQuery {
  page?: number;
  limit?: number;
  status?: ContractStatus;
  roomId?: string;
  tenantId?: string;
  propertyId?: string;
  search?: string;
}
