import { api } from "../lib/api";
import type { AuthUser } from "../types/auth";

interface ApiResult<T> { success: boolean; data: T; message?: string; }

export const authService = {
  async login(email: string, password: string) {
    const response = await api.post<ApiResult<{ user: AuthUser; token: string }>>("/auth/login", { email, password });
    return response.data.data;
  },
  async me() {
    const response = await api.get<ApiResult<{ user: AuthUser }>>("/auth/me");
    return response.data.data.user;
  },
  async updateProfile(input: { fullName?: string; phone?: string }) {
    const response = await api.patch<ApiResult<{ user: AuthUser }>>("/auth/profile", input);
    return response.data.data.user;
  },
  async changePassword(input: { currentPassword: string; newPassword: string }) {
    await api.patch("/auth/change-password", input);
  }
};
