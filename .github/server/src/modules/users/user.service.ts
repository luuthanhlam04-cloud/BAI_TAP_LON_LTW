import { randomInt } from "node:crypto";
import bcrypt from "bcrypt";
import { AppError } from "../../common/app-error";
import UserModel from "./user.model";
// Điều chỉnh import này theo export/path Contract model trong repository thực tế.
import ContractModel from "../contracts/contract.model";

const PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@$!";
const createTemporaryPassword = (): string =>
  Array.from({ length: 12 }, () => PASSWORD_ALPHABET[randomInt(PASSWORD_ALPHABET.length)]).join("");

const saltRounds = (): number => {
  const value = Number(process.env.BCRYPT_SALT_ROUNDS ?? 12);
  return Number.isInteger(value) && value >= 10 && value <= 15 ? value : 12;
};

const safeTenant = (user: {
  _id: unknown; fullName: string; email: string; phone: string; role: string;
  isActive: boolean; mustChangePassword: boolean; createdAt?: Date; updatedAt?: Date;
}) => ({
  id: String(user._id),
  fullName: user.fullName,
  email: user.email,
  phone: user.phone,
  role: user.role,
  isActive: user.isActive,
  mustChangePassword: user.mustChangePassword,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt
});

const assertTenantInOwnerScope = async (ownerId: string, tenantId: string) => {
  const tenant = await UserModel.findOne({ _id: tenantId, role: "TENANT" });
  if (!tenant) throw new AppError(404, "USER_NOT_FOUND", "Không tìm thấy người thuê");
  const linked = await ContractModel.exists({ ownerId, tenantId });
  if (!linked) throw new AppError(404, "USER_NOT_FOUND", "Không tìm thấy người thuê trong phạm vi quản lý của bạn");
  return tenant;
};

export const createTenant = async (input: { fullName: string; email: string; phone: string }) => {
  const existing = await UserModel.exists({ email: input.email.toLowerCase() });
  if (existing) throw new AppError(409, "USER_ALREADY_EXISTS", "Email đã được sử dụng");

  const temporaryPassword = createTemporaryPassword();
  const passwordHash = await bcrypt.hash(temporaryPassword, saltRounds());
  try {
    const tenant = await UserModel.create({
      fullName: input.fullName,
      email: input.email.toLowerCase(),
      phone: input.phone,
      passwordHash,
      role: "TENANT",
      isActive: true,
      mustChangePassword: true
    });
    // Plaintext chỉ trả đúng một lần ở response; tuyệt đối không log hoặc lưu lại.
    return { user: safeTenant(tenant), temporaryPassword };
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      throw new AppError(409, "USER_ALREADY_EXISTS", "Email đã được sử dụng");
    }
    throw error;
  }
};

export const listTenants = async (ownerId: string, page: number, limit: number) => {
  const tenantIds = await ContractModel.distinct("tenantId", { ownerId });
  const filter = { _id: { $in: tenantIds }, role: "TENANT" as const };
  const [items, total] = await Promise.all([
    UserModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    UserModel.countDocuments(filter)
  ]);
  return {
    items: items.map(safeTenant),
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) }
  };
};

export const getTenantById = async (ownerId: string, tenantId: string) => {
  const tenant = await assertTenantInOwnerScope(ownerId, tenantId);
  return safeTenant(tenant);
};

export const deactivateTenant = async (ownerId: string, tenantId: string) => {
  const tenant = await assertTenantInOwnerScope(ownerId, tenantId);
  if (!tenant.isActive) return { user: safeTenant(tenant), message: "Tài khoản đã được vô hiệu hóa trước đó" };
  tenant.isActive = false;
  await tenant.save();
  return { user: safeTenant(tenant), message: "Đã vô hiệu hóa tài khoản người thuê" };
};
