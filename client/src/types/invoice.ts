import type { ContractStatus } from './contract';
import type { PropertyRef, TenantSummary } from './room';

export type InvoiceStatus = 'UNPAID' | 'PAID';

export interface InvoiceUtilityLine {
  previous: number;
  current: number;
  usage: number;
  unitPrice: number;
  amount: number;
}

export interface InvoicePaymentSummary {
  id: string;
  amount: number;
  method: 'CASH' | 'BANK_TRANSFER' | 'OTHER';
  paidAt: string;
  note?: string;
}

export interface InvoiceRoomRef {
  _id: string;
  name: string;
  area?: number;
  propertyId: string | PropertyRef;
}

export interface InvoiceContractRef {
  _id: string;
  status: ContractStatus;
  startDate: string;
  expectedEndDate?: string;
  actualEndDate?: string;
}

export interface Invoice {
  id: string;
  _id: string;
  roomId: string | InvoiceRoomRef;
  contractId: string | InvoiceContractRef;
  tenantId: string | TenantSummary;
  ownerId: string | TenantSummary;
  period: string;
  dueDate: string;
  rentAmount: number;
  electricity: InvoiceUtilityLine;
  water: InvoiceUtilityLine;
  serviceFee: number;
  totalAmount: number;
  status: InvoiceStatus;
  isOverdue?: boolean;
  payment?: InvoicePaymentSummary | null;
  issuedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface TenantInvoiceListQuery {
  page?: number;
  limit?: number;
  status?: InvoiceStatus;
  period?: string;
}
