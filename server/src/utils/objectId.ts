import mongoose from 'mongoose';
import { z } from 'zod';

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

export function isValidObjectId(value: string): boolean {
  return OBJECT_ID_REGEX.test(value) && mongoose.Types.ObjectId.isValid(value);
}

export const objectIdSchema = z
  .string()
  .trim()
  .refine((val) => isValidObjectId(val), {
    message: 'Invalid ObjectId format',
  });
