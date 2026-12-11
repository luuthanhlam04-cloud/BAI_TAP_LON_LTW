import mongoose from "mongoose";
import { z } from "zod";

export const createTenantSchema = z.object({
  body: z.object({
    fullName: z.string().trim().min(1).max(100),
    email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
    phone: z.string().trim().min(1).max(30)
  }).strict()
});

export const tenantIdSchema = z.object({
  params: z.object({ id: z.string().refine(mongoose.isValidObjectId, "ID không hợp lệ") })
});

export const listTenantsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10)
  }).strict()
});
