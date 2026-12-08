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
import { imageUpload, uploadImage } from '../../utils/cloudinaryUpload';
import { AppError } from '../../utils/AppError';
import { ERROR_CODES } from '../../utils/errorCodes';
import { sendSuccess } from '../../utils/apiResponse';
import { Request, Response } from 'express';

export const ownerPropertyRouter = Router();
ownerPropertyRouter.use(authenticate, authorize('OWNER'));

ownerPropertyRouter.post(
  '/images/upload',
  imageUpload,
  asyncHandler(async (req: Request, res: Response) => {
    if (!req.file) {
      throw new AppError(400, ERROR_CODES.UPLOAD_INVALID_TYPE, 'No image file was provided');
    }
    const uploaded = await uploadImage(req.file.buffer, 'properties');
    return sendSuccess(res, { message: 'Property image uploaded successfully', data: uploaded });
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
