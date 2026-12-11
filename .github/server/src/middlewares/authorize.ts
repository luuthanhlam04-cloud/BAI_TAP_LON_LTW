import type { RequestHandler } from "express";
import { AppError } from "../common/app-error";

type Role = "OWNER" | "TENANT";

export const authorize = (...allowedRoles: Role[]): RequestHandler => (req, _res, next) => {
  if (!req.auth) {
    next(new AppError(401, "AUTH_UNAUTHORIZED", "Vui lòng đăng nhập"));
    return;
  }
  if (!allowedRoles.includes(req.auth.role)) {
    next(new AppError(403, "AUTH_FORBIDDEN", "Bạn không có quyền thực hiện thao tác này"));
    return;
  }
  next();
};
