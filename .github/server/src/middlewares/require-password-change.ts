import type { RequestHandler } from "express";
import { AppError } from "../common/app-error";

/** Gắn lên API nghiệp vụ cần bảo vệ; không gắn lên /auth/me và /auth/change-password. */
export const requirePasswordChange: RequestHandler = (req, _res, next) => {
  if (req.auth?.role === "TENANT" && req.auth.mustChangePassword) {
    next(new AppError(403, "AUTH_PASSWORD_CHANGE_REQUIRED", "Bạn phải đổi mật khẩu trước khi tiếp tục"));
    return;
  }
  next();
};
