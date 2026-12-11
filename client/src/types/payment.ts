import type { PropertyRef, TenantSummary } from './room';

export type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'OTHER';

export interface PaymentInvoiceRef {
  _id: string;
  period: string;
  totalAmount: number;
  status: 'UNPAID' | 'PAID';
  dueDate: string;
  issuedAt?: string;
  roomId?:
    | string
    | {
        _id: string;
        name: string;
        propertyId?: string | PropertyRef;
      };
  tenantId?: string | TenantSummary;
}

export interface Payment {
  id: string;
  _id: string;
  invoiceId: string | PaymentInvoiceRef;
  ownerId: string;
  amount: number;
  method: PaymentMethod;
  paidAt: string;
  note?: string;
  recordedBy: string | { _id: string; fullName: string; email: string };
  createdAt: string;
}

export interface CreatePaymentPayload {
  method: PaymentMethod;
  amount?: number;
  note?: string;
}

export interface PaymentListQuery {
  page?: number;
  limit?: number;
  method?: PaymentMethod;
  invoiceId?: string;
  period?: string;
  search?: string;
}
