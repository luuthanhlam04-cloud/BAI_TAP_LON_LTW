export type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'OTHER';

export interface CreatePaymentInput {
  method: PaymentMethod;
  amount?: number;
  note?: string;
}

export interface ListPaymentsQuery {
  page: number;
  limit: number;
  method?: PaymentMethod;
  invoiceId?: string;
  period?: string;
  search?: string;
}
