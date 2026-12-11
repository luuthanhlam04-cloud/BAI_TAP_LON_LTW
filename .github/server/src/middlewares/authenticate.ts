import type { RequestHandler } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import mongoose from "mongoose";
import { AppError } from "../common/app-error";
import UserModel from "../modules/users/user.model";

const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new AppError(500, "SERVER_CONFIG_ERROR", "JWT_SECRET chưa được cấu hình an toàn");
  }
  return secret;
};

export const authenticate: RequestHandler = async (req, _res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new AppError(401, "AUTH_UNAUTHORIZED", "Vui lòng đăng nhập");
    }

    const token = header.slice("Bearer ".length).trim();
    if (!token) throw new AppError(401, "AUTH_UNAUTHORIZED", "Token không hợp lệ");

    let payload: string | JwtPayload;
    try {
      payload = jwt.verify(token, getJwtSecret());
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new AppError(401, "AUTH_TOKEN_EXPIRED", "Phiên đăng nhập đã hết hạn");
      }
      throw new AppError(401, "AUTH_UNAUTHORIZED", "Token không hợp lệ");
    }

    if (typeof payload === "string" || typeof payload.sub !== "string" || !mongoose.isValidObjectId(payload.sub)) {
      throw new AppError(401, "AUTH_UNAUTHORIZED", "Token không hợp lệ");
    }

    const user = await UserModel.findById(payload.sub).select("role isActive mustChangePassword").lean();
    if (!user) throw new AppError(401, "AUTH_UNAUTHORIZED", "Tài khoản không tồn tại");
    if (!user.isActive) throw new AppError(403, "USER_INACTIVE", "Tài khoản đã bị vô hiệu hóa");

    req.auth = {
      sub: String(user._id),
      role: user.role,
      mustChangePassword: user.mustChangePassword
    };
    next();
  } catch (error) {
    next(error);
  }
};
