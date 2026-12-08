import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { AppError } from '../../utils/AppError';
import { ERROR_CODES } from '../../utils/errorCodes';
import * as propertyService from './property.service';

function requireOwnerId(req: Request): string {
  if (!req.user?.sub) {
    throw new AppError(401, ERROR_CODES.AUTH_UNAUTHORIZED, 'Authentication required');
  }
  return req.user.sub;
}

export async function listPropertiesController(req: Request, res: Response) {
  const result = await propertyService.listOwnerProperties(
    requireOwnerId(req),
    req.validated?.query as propertyService.PropertyListQuery
  );
  return sendSuccess(res, {
    message: 'Properties fetched successfully',
    data: result.items,
    meta: result.meta,
  });
}

export async function getPropertyController(req: Request, res: Response) {
  const { id } = req.validated?.params as { id: string };
  const property = await propertyService.getOwnerProperty(requireOwnerId(req), id);
  return sendSuccess(res, { message: 'Property fetched successfully', data: property });
}

export async function createPropertyController(req: Request, res: Response) {
  const property = await propertyService.createProperty(
    requireOwnerId(req),
    req.validated?.body as propertyService.PropertyInput
  );
  return sendSuccess(res, { status: 201, message: 'Property created successfully', data: property });
}

export async function updatePropertyController(req: Request, res: Response) {
  const { id } = req.validated?.params as { id: string };
  const property = await propertyService.updateProperty(
    requireOwnerId(req),
    id,
    req.validated?.body as Partial<propertyService.PropertyInput>
  );
  return sendSuccess(res, { message: 'Property updated successfully', data: property });
}

export async function deactivatePropertyController(req: Request, res: Response) {
  const { id } = req.validated?.params as { id: string };
  const property = await propertyService.deactivateProperty(requireOwnerId(req), id);
  return sendSuccess(res, { message: 'Property deactivated successfully', data: property });
}
