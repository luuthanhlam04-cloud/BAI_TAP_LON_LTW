export type UserRole = "OWNER" | "TENANT";

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  mustChangePassword: boolean;
  isActive: boolean;
}

export interface ApiErrorBody {
  success?: false;
  error?: { code?: string; message?: string; details?: unknown };
}
