import { describe, expect, it } from 'vitest';
import { AppError } from './AppError';
import { ERROR_CODES } from './errorCodes';
import { cleanupImageAssets, uploadImages } from './cloudinaryUpload';

describe('Cloudinary image upload validation', () => {
  it('rejects content with a forged allowed MIME header before calling Cloudinary', async () => {
    await expect(uploadImages(
      [{ buffer: Buffer.from('not an image'), mimetype: 'image/jpeg' }],
      'rooms',
      '507f1f77bcf86cd799439011'
    )).rejects.toMatchObject({
      status: 400,
      code: ERROR_CODES.UPLOAD_INVALID_TYPE,
    } satisfies Partial<AppError>);
  });

  it('rejects cleanup requests for assets outside the authenticated owner folder', async () => {
    await expect(cleanupImageAssets(
      ['boarding-house/rooms/another-owner/image'],
      'rooms',
      '507f1f77bcf86cd799439011'
    )).rejects.toMatchObject({
      status: 400,
      code: ERROR_CODES.UPLOAD_INVALID_TYPE,
    });
  });
});
