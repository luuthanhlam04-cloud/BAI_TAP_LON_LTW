import { apiClient } from './apiClient';
import type { ApiSuccessResponse, PaginationMeta } from '../types/api';
import type {
  Contract,
  ContractListQuery,
  CreateContractPayload,
  EndContractPayload,
} from '../types/contract';
import type { RoomSummary, TenantSummary } from '../types/room';

export const contractService = {
  async getContracts(
    query: ContractListQuery = {}
  ): Promise<{ items: Contract[]; meta: PaginationMeta }> {
    const params: Record<string, string | number> = {};
    if (query.page) params.page = query.page;
    if (query.limit) params.limit = query.limit;
    if (query.status) params.status = query.status;
    if (query.roomId) params.roomId = query.roomId;
    if (query.tenantId) params.tenantId = query.tenantId;
    if (query.propertyId) params.propertyId = query.propertyId;
    if (query.search && query.search.trim()) params.search = query.search.trim();

    const response = await apiClient.get<ApiSuccessResponse<Contract[], PaginationMeta>>(
      '/contracts',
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

  async getContractById(id: string): Promise<Contract> {
    const response = await apiClient.get<ApiSuccessResponse<Contract>>(`/contracts/${id}`);
    return response.data.data;
  },

  async createContract(payload: CreateContractPayload): Promise<Contract> {
    const response = await apiClient.post<ApiSuccessResponse<Contract>>(
      '/contracts',
      payload
    );
    return response.data.data;
  },

  async endContract(id: string, payload: EndContractPayload = {}): Promise<Contract> {
    const response = await apiClient.patch<ApiSuccessResponse<Contract>>(
      `/contracts/${id}/end`,
      payload
    );
    return response.data.data;
  },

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

  /**
   * Đọc danh sách phòng AVAILABLE từ module Rooms (Thành viên 3, Handbook §15.3)
   * phục vụ form tạo hợp đồng.
   */
  async getAvailableRooms(): Promise<RoomSummary[]> {
    const response = await apiClient.get<ApiSuccessResponse<RoomSummary[]>>('/rooms', {
      params: { status: 'AVAILABLE', page: 1, limit: 100 },
    });
    return response.data.data;
  },

  /**
   * Đọc danh sách Tenant từ module Users (Thành viên 2, Handbook §15.4)
   * phục vụ form tạo hợp đồng.
   */
  async getTenants(): Promise<TenantSummary[]> {
    const response = await apiClient.get<ApiSuccessResponse<TenantSummary[]>>(
      '/users/tenants',
      { params: { page: 1, limit: 100 } }
    );
    return response.data.data;
  },
};
