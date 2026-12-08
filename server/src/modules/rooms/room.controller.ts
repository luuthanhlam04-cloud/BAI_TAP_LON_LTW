import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { AppError } from '../../utils/AppError';
import { ERROR_CODES } from '../../utils/errorCodes';
import * as roomService from './room.service';

function requireOwnerId(req: Request): string {
  if (!req.user?.sub) {
    throw new AppError(401, ERROR_CODES.AUTH_UNAUTHORIZED, 'Authentication required');
  }
  return req.user.sub;
}

export async function listRoomsController(req: Request, res: Response) {
  const result = await roomService.listOwnerRooms(
    requireOwnerId(req),
    req.validated?.query as roomService.RoomListQuery
  );
  return sendSuccess(res, { message: 'Rooms fetched successfully', data: result.items, meta: result.meta });
}

export async function getRoomController(req: Request, res: Response) {
  const { id } = req.validated?.params as { id: string };
  const room = await roomService.getOwnerRoom(requireOwnerId(req), id);
  return sendSuccess(res, { message: 'Room fetched successfully', data: room });
}

export async function createRoomController(req: Request, res: Response) {
  const room = await roomService.createRoom(
    requireOwnerId(req),
    req.validated?.body as roomService.RoomInput
  );
  return sendSuccess(res, { status: 201, message: 'Room created successfully', data: room });
}

export async function updateRoomController(req: Request, res: Response) {
  const { id } = req.validated?.params as { id: string };
  const room = await roomService.updateRoom(
    requireOwnerId(req),
    id,
    req.validated?.body as Partial<roomService.RoomInput>
  );
  return sendSuccess(res, { message: 'Room updated successfully', data: room });
}

export async function deleteRoomController(req: Request, res: Response) {
  const { id } = req.validated?.params as { id: string };
  await roomService.deleteRoom(requireOwnerId(req), id);
  res.status(204).send();
}
