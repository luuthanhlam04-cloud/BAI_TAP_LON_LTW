export type RoomStatus = 'AVAILABLE' | 'OCCUPIED';

export interface PropertyRef {
  _id: string;
  id?: string;
  name: string;
  address: string;
}

export interface RoomSummary {
  _id: string;
  id?: string;
  propertyId: string | PropertyRef;
  name: string;
  area: number;
  rentPrice: number;
  electricityUnitPrice: number;
  waterUnitPrice: number;
  serviceFee: number;
  status: RoomStatus;
}

export interface TenantSummary {
  _id: string;
  id?: string;
  fullName: string;
  email: string;
  phone: string;
  isActive?: boolean;
}
