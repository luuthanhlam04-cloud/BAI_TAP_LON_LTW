import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "../common/app-error";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Dữ liệu không hợp lệ",
        details: error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message }))
      }
    });
    return;
  }

  if (error && typeof error === "object" && "code" in error && error.code === 11000) {
    res.status(409).json({
      success: false,
      error: { code: "USER_ALREADY_EXISTS", message: "Email đã được sử dụng" }
    });
    return;
  }

  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      error: { code: error.code, message: error.message, ...(error.details ? { details: error.details } : {}) }
    });
    return;
  }

  // Không trả stack trace hoặc thông tin nội bộ về frontend.
  console.error("Unhandled request error:", error);
  res.status(500).json({
    success: false,
    error: { code: "INTERNAL_SERVER_ERROR", message: "Đã xảy ra lỗi máy chủ" }
  });
};
