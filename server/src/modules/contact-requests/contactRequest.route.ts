import { Router, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { AppError } from '../../utils/AppError';
import { ERROR_CODES } from '../../utils/errorCodes';
import { sendSuccess } from '../../utils/apiResponse';
import {
  contactRequestListQuerySchema,
  createContactRequestSchema,
  type ContactRequestListQuery,
  type CreateContactRequestInput,
} from './contactRequest.validation';
import { createContactRequest, listOwnerContactRequests } from './contactRequest.service';

export const contactRequestRouter = Router();

const contactRequestLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: ERROR_CODES.CONTACT_REQUEST_RATE_LIMITED,
        message: 'Too many contact requests. Please try again later.',
      },
    });
  },
});

contactRequestRouter.post(
  '/',
  contactRequestLimiter,
  validate({ body: createContactRequestSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await createContactRequest(req.validated?.body as CreateContactRequestInput);
    return sendSuccess(res, { status: 201, message: 'Contact request received', data });
  })
);

contactRequestRouter.get(
  '/',
  authenticate,
  authorize('OWNER'),
  validate({ query: contactRequestListQuerySchema }),
  asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.sub) {
      throw new AppError(401, ERROR_CODES.AUTH_UNAUTHORIZED, 'Authentication required');
    }
    const result = await listOwnerContactRequests(
      req.user.sub,
      req.validated?.query as ContactRequestListQuery
    );
    return sendSuccess(res, {
      message: 'Contact requests fetched successfully',
      data: result.items,
      meta: result.meta,
    });
  })
);
