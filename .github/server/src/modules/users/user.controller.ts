import type { Request, Response } from "express";
import * as userService from "./user.service";

export const createTenant = async (req: Request, res: Response) => {
  const data = await userService.createTenant(req.body);
  res.status(201).json({ success: true, message: "Tạo tài khoản người thuê thành công", data });
};

export const listTenants = async (req: Request, res: Response) => {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 10);
  const result = await userService.listTenants(req.auth!.sub, page, limit);
  res.status(200).json({ success: true, data: result.items, meta: result.meta });
};

export const getTenant = async (req: Request, res: Response) => {
  const user = await userService.getTenantById(req.auth!.sub, req.params.id);
  res.status(200).json({ success: true, data: { user } });
};

export const deactivateTenant = async (req: Request, res: Response) => {
  const result = await userService.deactivateTenant(req.auth!.sub, req.params.id);
  res.status(200).json({ success: true, message: result.message, data: { user: result.user } });
};
