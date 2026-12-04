import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const DEFAULT_DEV_JWT_SECRET = 'dev_jwt_secret_change_in_production';
const DEFAULT_LOCAL_MONGO_URI = 'mongodb://127.0.0.1:27017/boarding_house';
const DEFAULT_LOCAL_CLIENT_URL = 'http://localhost:5173';

const envSchema = z
  .object({
    PORT: z.coerce.number().int().positive().default(5000),
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    MONGODB_URI: z.string().trim().min(1).default(DEFAULT_LOCAL_MONGO_URI),
    JWT_SECRET: z.string().min(1).default(DEFAULT_DEV_JWT_SECRET),
    JWT_EXPIRES_IN: z.string().trim().min(1).default('2h'),
    CLIENT_URL: z
      .string()
      .trim()
      .min(1)
      .default(DEFAULT_LOCAL_CLIENT_URL)
      .transform((url) => url.replace(/\/+$/, '')),
    CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
    CLOUDINARY_API_KEY: z.string().optional().default(''),
    CLOUDINARY_API_SECRET: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.CLIENT_URL === '*') {
      ctx.addIssue({
        code: 'custom',
        path: ['CLIENT_URL'],
        message: 'Wildcard "*" is not allowed for CLIENT_URL (Handbook §36.4)',
      });
    } else if (!/^https?:\/\/.+/.test(data.CLIENT_URL)) {
      ctx.addIssue({
        code: 'custom',
        path: ['CLIENT_URL'],
        message: 'CLIENT_URL must be a valid http(s) origin URL',
      });
    }

    if (data.NODE_ENV === 'production') {
      if (data.JWT_SECRET === DEFAULT_DEV_JWT_SECRET || data.JWT_SECRET.length < 32) {
        ctx.addIssue({
          code: 'custom',
          path: ['JWT_SECRET'],
          message:
            'Production JWT_SECRET must be explicitly set and at least 32 characters long',
        });
      }
      if (data.MONGODB_URI === DEFAULT_LOCAL_MONGO_URI) {
        ctx.addIssue({
          code: 'custom',
          path: ['MONGODB_URI'],
          message: 'Production MONGODB_URI must not use the local development fallback',
        });
      }
      if (data.CLIENT_URL === DEFAULT_LOCAL_CLIENT_URL) {
        ctx.addIssue({
          code: 'custom',
          path: ['CLIENT_URL'],
          message: 'Production CLIENT_URL must not use localhost fallback',
        });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    '[Config] Invalid environment variables:',
    z.flattenError(parsed.error).fieldErrors
  );
  throw new Error('Invalid environment configuration');
}

export const env = parsed.data;
