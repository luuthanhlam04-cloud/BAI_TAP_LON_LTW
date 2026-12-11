import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";
import { AppError } from "../../common/app-error";
import UserModel from "../users/user.model";

const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new AppError(500, "SERVER_CONFIG_ERROR", "JWT_SECRET chưa được cấu hình an toàn");
  return secret;
};

const saltRounds = (): number => {
  const value = Number(process.env.BCRYPT_SALT_ROUNDS ?? 12);
  return Number.isInteger(value) && value >= 10 && value <= 15 ? value : 12;
};

const safeUser = (user: {
  _id: unknown; fullName: string; email: string; phone: string; role: "OWNER" | "TENANT";
  mustChangePassword: boolean; isActive: boolean;
}) => ({
  id: String(user._id),
  fullName: user.fullName,
  email: user.email,
  phone: user.phone,
  role: user.role,
  mustChangePassword: user.mustChangePassword,
  isActive: user.isActive
});

export const login = async (email: string, password: string) => {
  const user = await UserModel.findOne({ email: email.toLowerCase() }).select("+passwordHash");
  if (!user) throw new AppError(401, "AUTH_INVALID_CREDENTIALS", "Email hoặc mật khẩu không chính xác");
  if (!user.isActive) throw new AppError(403, "USER_INACTIVE", "Tài khoản đã bị vô hiệu hóa");

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) throw new AppError(401, "AUTH_INVALID_CREDENTIALS", "Email hoặc mật khẩu không chính xác");

  const expiresIn = (process.env.JWT_EXPIRES_IN || "1d") as SignOptions["expiresIn"];
  const token = jwt.sign(
    { role: user.role },
    getJwtSecret(),
    { subject: String(user._id), expiresIn }
  );

  return { user: safeUser(user), token };
};

export const getMe = async (userId: string) => {
  const user = await UserModel.findById(userId);
  if (!user) throw new AppError(404, "USER_NOT_FOUND", "Không tìm thấy tài khoản");
  if (!user.isActive) throw new AppError(403, "USER_INACTIVE", "Tài khoản đã bị vô hiệu hóa");
  return safeUser(user);
};

export const updateProfile = async (userId: string, input: { fullName?: string; phone?: string }) => {
  const user = await UserModel.findByIdAndUpdate(userId, { $set: input }, { new: true, runValidators: true });
  if (!user) throw new AppError(404, "USER_NOT_FOUND", "Không tìm thấy tài khoản");
  return safeUser(user);
};

export const changePassword = async (userId: string, currentPassword: string, newPassword: string) => {
  const user = await UserModel.findById(userId).select("+passwordHash");
  if (!user) throw new AppError(404, "USER_NOT_FOUND", "Không tìm thấy tài khoản");
  if (!user.isActive) throw new AppError(403, "USER_INACTIVE", "Tài khoản đã bị vô hiệu hóa");

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) throw new AppError(400, "AUTH_CURRENT_PASSWORD_INVALID", "Mật khẩu hiện tại không chính xác");
  if (currentPassword === newPassword) throw new AppError(400, "AUTH_PASSWORD_UNCHANGED", "Mật khẩu mới phải khác mật khẩu hiện tại");

  user.passwordHash = await bcrypt.hash(newPassword, saltRounds());
  user.mustChangePassword = false;
  await user.save();
  return { message: "Đổi mật khẩu thành công" };
};
