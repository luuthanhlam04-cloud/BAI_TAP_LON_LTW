import type { Request, Response } from "express";
import * as authService from "./auth.service";

export const login = async (req: Request, res: Response) => {
  const data = await authService.login(req.body.email, req.body.password);
  res.status(200).json({ success: true, message: "Đăng nhập thành công", data });
};

export const me = async (req: Request, res: Response) => {
  const user = await authService.getMe(req.auth!.sub);
  res.status(200).json({ success: true, data: { user } });
};

export const updateProfile = async (req: Request, res: Response) => {
  const user = await authService.updateProfile(req.auth!.sub, req.body);
  res.status(200).json({ success: true, message: "Cập nhật hồ sơ thành công", data: { user } });
};

export const changePassword = async (req: Request, res: Response) => {
  const data = await authService.changePassword(req.auth!.sub, req.body.currentPassword, req.body.newPassword);
  res.status(200).json({ success: true, ...data });
};
