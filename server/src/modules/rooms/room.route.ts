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
import { imageUpload, uploadImage } from '../../utils/cloudinaryUpload';
import { AppError } from '../../utils/AppError';
import { ERROR_CODES } from '../../utils/errorCodes';

export const ownerRoomRouter = Router();
ownerRoomRouter.use(authenticate, authorize('OWNER'));

ownerRoomRouter.post(
  '/images/upload',
  imageUpload,
  asyncHandler(async (req: Request, res: Response) => {
    if (!req.file) {
      throw new AppError(400, ERROR_CODES.UPLOAD_INVALID_TYPE, 'No image file was provided');
    }
    const uploaded = await uploadImage(req.file.buffer, 'rooms');
    return sendSuccess(res, { message: 'Room image uploaded successfully', data: uploaded });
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
