import { api } from "../lib/api";
import type { AuthUser } from "../types/auth";

interface ApiResult<T> { success: boolean; data: T; message?: string; meta?: { page: number; limit: number; total: number; totalPages: number }; }

export interface TenantListResult {
  items: AuthUser[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export const userService = {
  async listTenants(page = 1, limit = 10): Promise<TenantListResult> {
    const response = await api.get<ApiResult<AuthUser[]>>("/users/tenants", { params: { page, limit } });
    return { items: response.data.data, meta: response.data.meta ?? { page, limit, total: 0, totalPages: 0 } };
  },
  async getTenant(id: string): Promise<AuthUser> {
    const response = await api.get<ApiResult<{ user: AuthUser }>>(`/users/tenants/${id}`);
    return response.data.data.user;
  },
  async createTenant(input: { fullName: string; email: string; phone: string }) {
    const response = await api.post<ApiResult<{ user: AuthUser; temporaryPassword: string }>>("/users/tenants", input);
    return response.data.data;
  },
  async deactivateTenant(id: string) {
    const response = await api.patch<ApiResult<{ user: AuthUser }>>(`/users/tenants/${id}/deactivate`);
    return response.data.data.user;
  }
};
