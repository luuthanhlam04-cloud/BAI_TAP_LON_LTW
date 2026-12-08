import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env';
import { AppError } from './AppError';
import { ERROR_CODES } from './errorCodes';

export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      callback(new AppError(400, ERROR_CODES.UPLOAD_INVALID_TYPE, 'Only JPG, PNG or WebP images are allowed'));
      return;
    }
    callback(null, true);
  },
}).single('image');

export async function uploadImage(buffer: Buffer, folder: 'properties' | 'rooms') {
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    throw new AppError(
      503,
      ERROR_CODES.UPLOAD_INVALID_TYPE,
      'Cloudinary is not configured on the server'
    );
  }

  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });

  return new Promise<{ url: string; publicId: string }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `boarding-house/${folder}`, resource_type: 'image' },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new AppError(500, ERROR_CODES.INTERNAL_ERROR, 'Image upload failed'));
          return;
        }
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    stream.end(buffer);
  });
}
