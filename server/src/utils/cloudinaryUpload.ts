import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { fileTypeFromBuffer } from 'file-type';
import { env } from '../config/env';
import { AppError } from './AppError';
import { ERROR_CODES } from './errorCodes';
import { PropertyModel } from '../modules/properties/property.model';
import { RoomModel } from '../modules/rooms/room.model';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 5 },
  fileFilter: (_req, file, callback) => {
    if (!ACCEPTED_IMAGE_TYPES.has(file.mimetype)) {
      callback(new AppError(400, ERROR_CODES.UPLOAD_INVALID_TYPE, 'Only JPG, PNG or WebP images are allowed'));
      return;
    }
    callback(null, true);
  },
}).array('images', 5);

async function validateImage(buffer: Buffer, declaredMimeType: string) {
  const detected = await fileTypeFromBuffer(buffer);
  if (!detected || !ACCEPTED_IMAGE_TYPES.has(detected.mime) || detected.mime !== declaredMimeType) {
    throw new AppError(400, ERROR_CODES.UPLOAD_INVALID_TYPE, 'Image content does not match an allowed image type');
  }
}

function requireCloudinaryConfiguration() {
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    throw new AppError(
      503,
      ERROR_CODES.UPLOAD_NOT_CONFIGURED,
      'Cloudinary is not configured on the server'
    );
  }
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export async function uploadImages(
  files: Array<{ buffer: Buffer; mimetype: string }>,
  folder: 'properties' | 'rooms',
  ownerId: string
) {
  if (files.length === 0 || files.length > 5) {
    throw new AppError(400, ERROR_CODES.UPLOAD_INVALID_TYPE, 'Provide between 1 and 5 images');
  }
  await Promise.all(files.map((file) => validateImage(file.buffer, file.mimetype)));
  requireCloudinaryConfiguration();

  const uploaded: Array<{ url: string; publicId: string }> = [];
  try {
    for (const file of files) {
      uploaded.push(await uploadImageBuffer(file.buffer, folder, ownerId));
    }
    return uploaded;
  } catch (error) {
    try {
      await cleanupImageAssets(uploaded.map(({ publicId }) => publicId), folder, ownerId);
    } catch (cleanupError) {
      console.error('[CloudinaryCleanupError]', cleanupError);
    }
    throw error;
  }
}

export async function cleanupImageAssets(
  publicIds: string[],
  folder: 'properties' | 'rooms',
  ownerId: string
) {
  const expectedPrefix = `boarding-house/${folder}/${ownerId}/`;
  if (publicIds.length > 5 || publicIds.some((publicId) => {
    const assetName = publicId.startsWith(expectedPrefix)
      ? publicId.slice(expectedPrefix.length)
      : '';
    return !assetName || assetName.includes('/') || assetName.includes('..');
  })) {
    throw new AppError(400, ERROR_CODES.UPLOAD_INVALID_TYPE, 'Image asset does not belong to this owner');
  }
  if (publicIds.length === 0) return;
  requireCloudinaryConfiguration();
  await Promise.all(
    publicIds.map(async (publicId) => {
      const imagePattern = new RegExp(`${publicId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\.[^/]+$`);
      const referenced = folder === 'properties'
        ? await PropertyModel.exists({ images: { $regex: imagePattern } })
        : await RoomModel.exists({ images: { $regex: imagePattern } });
      if (referenced) {
        throw new AppError(409, ERROR_CODES.VALIDATION_ERROR, 'Cannot remove an image that is in use');
      }
      await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
    })
  );
}

function uploadImageBuffer(buffer: Buffer, folder: 'properties' | 'rooms', ownerId: string) {
  return new Promise<{ url: string; publicId: string }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `boarding-house/${folder}/${ownerId}`, resource_type: 'image' },
      (error: Error | undefined, result: { secure_url: string; public_id: string } | undefined) => {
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
