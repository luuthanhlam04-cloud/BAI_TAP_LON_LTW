import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  propertyIdParamSchema,
  propertyBodySchema,
  updatePropertyBodySchema,
  listPropertiesQuerySchema,
} from './property.validation';
import {
  createPropertyController,
  deactivatePropertyController,
  getPropertyController,
  listPropertiesController,
  updatePropertyController,
} from './property.controller';
import { AppError } from '../../utils/AppError';
import { ERROR_CODES } from '../../utils/errorCodes';
import { sendSuccess } from '../../utils/apiResponse';
import { Request, Response } from 'express';
import { z } from 'zod';
import { cleanupImageAssets, imageUpload, uploadImages } from '../../utils/cloudinaryUpload';

export const ownerPropertyRouter = Router();
ownerPropertyRouter.use(authenticate, authorize('OWNER'));

function requireOwnerId(req: Request) {
  if (!req.user?.sub) {
    throw new AppError(401, ERROR_CODES.AUTH_UNAUTHORIZED, 'Authentication required');
  }
  return req.user.sub;
}

ownerPropertyRouter.post(
  '/images/upload',
  imageUpload,
  asyncHandler(async (req: Request, res: Response) => {
    if (!Array.isArray(req.files) || req.files.length === 0) {
      throw new AppError(400, ERROR_CODES.UPLOAD_INVALID_TYPE, 'No image files were provided');
    }
    const uploaded = await uploadImages(req.files, 'properties', requireOwnerId(req));
    return sendSuccess(res, { message: 'Property image uploaded successfully', data: uploaded });
  })
);

ownerPropertyRouter.post(
  '/images/cleanup',
  validate({ body: z.object({ publicIds: z.array(z.string().max(300)).max(5) }).strict() }),
  asyncHandler(async (req: Request, res: Response) => {
    const { publicIds } = req.validated?.body as { publicIds: string[] };
    await cleanupImageAssets(publicIds, 'properties', requireOwnerId(req));
    return sendSuccess(res, { message: 'Unreferenced property images removed', data: null });
  })
);

ownerPropertyRouter.get(
  '/',
  validate({ query: listPropertiesQuerySchema }),
  asyncHandler(listPropertiesController)
);
ownerPropertyRouter.get(
  '/:id',
  validate({ params: propertyIdParamSchema }),
  asyncHandler(getPropertyController)
);
ownerPropertyRouter.post(
  '/',
  validate({ body: propertyBodySchema }),
  asyncHandler(createPropertyController)
);
ownerPropertyRouter.put(
  '/:id',
  validate({ params: propertyIdParamSchema, body: updatePropertyBodySchema }),
  asyncHandler(updatePropertyController)
);
ownerPropertyRouter.delete(
  '/:id',
  validate({ params: propertyIdParamSchema }),
  asyncHandler(deactivatePropertyController)
);
