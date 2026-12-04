import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const DEFAULT_DEV_JWT_SECRET = 'dev_jwt_secret_change_in_production';

const envSchema = z
  .object({
    PORT: z.coerce.number().int().positive().default(5000),
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    MONGODB_URI: z
      .string()
      .min(1)
      .default('mongodb://127.0.0.1:27017/boarding_house'),
    JWT_SECRET: z.string().min(1).default(DEFAULT_DEV_JWT_SECRET),
    JWT_EXPIRES_IN: z.string().min(1).default('2h'),
    CLIENT_URL: z.string().min(1).default('http://localhost:5173'),
    CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
    CLOUDINARY_API_KEY: z.string().optional().default(''),
    CLOUDINARY_API_SECRET: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.CLIENT_URL.trim() === '*') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['CLIENT_URL'],
        message: 'Wildcard "*" is not allowed for CLIENT_URL (Handbook §36.4)',
      });
    }

    if (data.NODE_ENV === 'production') {
      if (data.JWT_SECRET === DEFAULT_DEV_JWT_SECRET || data.JWT_SECRET.length < 32) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_SECRET'],
          message:
            'Production JWT_SECRET must be explicitly set and at least 32 characters long',
        });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    '[Config] Invalid environment variables:',
    parsed.error.flatten().fieldErrors
  );
  throw new Error('Invalid environment configuration');
}

export const env = parsed.data;
