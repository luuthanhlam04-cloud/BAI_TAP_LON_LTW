import { apiClient } from './apiClient';
import type { ApiSuccessResponse, PaginationMeta } from '../types/api';
import type {
  CreatePaymentPayload,
  Payment,
  PaymentListQuery,
} from '../types/payment';

export const paymentService = {
  async getPayments(
    query: PaymentListQuery = {}
  ): Promise<{ items: Payment[]; meta: PaginationMeta }> {
    const params: Record<string, string | number> = {};
    if (query.page) params.page = query.page;
    if (query.limit) params.limit = query.limit;
    if (query.method) params.method = query.method;
    if (query.invoiceId) params.invoiceId = query.invoiceId;
    if (query.period && query.period.trim()) params.period = query.period.trim();
    if (query.search && query.search.trim()) params.search = query.search.trim();

    const response = await apiClient.get<ApiSuccessResponse<Payment[], PaginationMeta>>(
      '/payments',
      { params }
    );

    return {
      items: response.data.data,
      meta: response.data.meta ?? {
        page: query.page ?? 1,
        limit: query.limit ?? 10,
        total: response.data.data.length,
        totalPages: response.data.data.length > 0 ? 1 : 0,
      },
    };
  },

  async getPaymentById(id: string): Promise<Payment> {
    const response = await apiClient.get<ApiSuccessResponse<Payment>>(`/payments/${id}`);
    return response.data.data;
  },

  async recordPayment(
    invoiceId: string,
    payload: CreatePaymentPayload
  ): Promise<Payment> {
    const response = await apiClient.post<ApiSuccessResponse<Payment>>(
      `/invoices/${invoiceId}/payments`,
      payload
    );
    return response.data.data;
  },
};
