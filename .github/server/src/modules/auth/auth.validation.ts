import { z } from "zod";

export const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
    password: z.string().min(1).max(128)
  }).strict()
});

export const updateProfileSchema = z.object({
  body: z.object({
    fullName: z.string().trim().min(1).max(100).optional(),
    phone: z.string().trim().min(1).max(30).optional()
  }).strict().refine((value) => Object.keys(value).length > 0, "Cần ít nhất một trường để cập nhật")
});

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z.string().min(8).max(128)
  }).strict()
});
