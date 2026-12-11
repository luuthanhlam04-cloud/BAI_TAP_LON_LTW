import { apiClient } from './apiClient';
import type { ApiSuccessResponse, PaginationMeta } from '../types/api';
import type { Contract } from '../types/contract';
import type { Invoice, TenantInvoiceListQuery } from '../types/invoice';

export const tenantInvoiceService = {
  async getTenantContracts(
    query: { page?: number; limit?: number; status?: 'ACTIVE' | 'ENDED' } = {}
  ): Promise<{ items: Contract[]; meta: PaginationMeta }> {
    const response = await apiClient.get<ApiSuccessResponse<Contract[], PaginationMeta>>(
      '/tenant/contracts',
      { params: query }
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

  async getTenantInvoices(
    query: TenantInvoiceListQuery = {}
  ): Promise<{ items: Invoice[]; meta: PaginationMeta }> {
    const params: Record<string, string | number> = {};
    if (query.page) params.page = query.page;
    if (query.limit) params.limit = query.limit;
    if (query.status) params.status = query.status;
    if (query.period && query.period.trim()) params.period = query.period.trim();

    const response = await apiClient.get<ApiSuccessResponse<Invoice[], PaginationMeta>>(
      '/tenant/invoices',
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

  async getTenantAllUnpaidInvoices(): Promise<Invoice[]> {
    const firstPage = await this.getTenantInvoices({
      page: 1,
      limit: 100,
      status: 'UNPAID',
    });

    const allItems = [...firstPage.items];
    const totalPages = firstPage.meta.totalPages;

    for (let page = 2; page <= totalPages; page += 1) {
      const nextPage = await this.getTenantInvoices({
        page,
        limit: 100,
        status: 'UNPAID',
      });
      allItems.push(...nextPage.items);
    }

    return allItems;
  },

  async getTenantInvoiceById(id: string): Promise<Invoice> {
    const response = await apiClient.get<ApiSuccessResponse<Invoice>>(
      `/tenant/invoices/${id}`
    );
    return response.data.data;
  },
};
