import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  roomIdParamSchema,
  roomBodySchema,
  updateRoomBodySchema,
  listRoomsQuerySchema,
  publicRoomsQuerySchema,
} from './room.validation';
import {
  createRoomController,
  deleteRoomController,
  getRoomController,
  listRoomsController,
  updateRoomController,
} from './room.controller';
import { roomIdParamSchema as publicRoomIdParamSchema } from './room.validation';
import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { getPublicRoom, listPublicRooms } from './room.service';
import { imageUpload, uploadImages } from '../../utils/cloudinaryUpload';
import { AppError } from '../../utils/AppError';
import { ERROR_CODES } from '../../utils/errorCodes';
import { z } from 'zod';
import { cleanupImageAssets } from '../../utils/cloudinaryUpload';

export const ownerRoomRouter = Router();
ownerRoomRouter.use(authenticate, authorize('OWNER'));

function requireOwnerId(req: Request) {
  if (!req.user?.sub) {
    throw new AppError(401, ERROR_CODES.AUTH_UNAUTHORIZED, 'Authentication required');
  }
  return req.user.sub;
}

ownerRoomRouter.post(
  '/images/upload',
  imageUpload,
  asyncHandler(async (req: Request, res: Response) => {
    if (!Array.isArray(req.files) || req.files.length === 0) {
      throw new AppError(400, ERROR_CODES.UPLOAD_INVALID_TYPE, 'No image files were provided');
    }
    const uploaded = await uploadImages(req.files, 'rooms', requireOwnerId(req));
    return sendSuccess(res, { message: 'Room image uploaded successfully', data: uploaded });
  })
);

ownerRoomRouter.post(
  '/images/cleanup',
  validate({ body: z.object({ publicIds: z.array(z.string().max(300)).max(5) }).strict() }),
  asyncHandler(async (req: Request, res: Response) => {
    const { publicIds } = req.validated?.body as { publicIds: string[] };
    await cleanupImageAssets(publicIds, 'rooms', requireOwnerId(req));
    return sendSuccess(res, { message: 'Unreferenced room images removed', data: null });
  })
);

ownerRoomRouter.get('/', validate({ query: listRoomsQuerySchema }), asyncHandler(listRoomsController));
ownerRoomRouter.get('/:id', validate({ params: roomIdParamSchema }), asyncHandler(getRoomController));
ownerRoomRouter.post('/', validate({ body: roomBodySchema }), asyncHandler(createRoomController));
ownerRoomRouter.put('/:id', validate({ params: roomIdParamSchema, body: updateRoomBodySchema }), asyncHandler(updateRoomController));
ownerRoomRouter.delete('/:id', validate({ params: roomIdParamSchema }), asyncHandler(deleteRoomController));

export const publicRoomRouter = Router();

publicRoomRouter.get(
  '/',
  validate({ query: publicRoomsQuerySchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await listPublicRooms(req.validated?.query as never);
    return sendSuccess(res, {
      message: 'Public rooms fetched successfully',
      data: result.items,
      meta: result.meta,
    });
  })
);

publicRoomRouter.get(
  '/:id',
  validate({ params: publicRoomIdParamSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.validated?.params as { id: string };
    const room = await getPublicRoom(id);
    return sendSuccess(res, { message: 'Public room fetched successfully', data: room });
  })
);
