import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import app from '../../app';
import { env } from '../../config/env';
import { UserModel } from '../users/user.model';
import { PropertyModel } from './property.model';
import { ERROR_CODES } from '../../utils/errorCodes';

const OWNER_ID = '507f1f77bcf86cd799439011';
const OTHER_OWNER_ID = '507f1f77bcf86cd799439012';
const PROPERTY_ID = '507f1f77bcf86cd799439013';

function mockUserLookup() {
  const chain = {
    select: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue({
      _id: new mongoose.Types.ObjectId(OWNER_ID),
      role: 'OWNER',
      isActive: true,
      mustChangePassword: false,
    }),
  };
  vi.spyOn(UserModel, 'findById').mockReturnValue(chain as never);
}

describe('Property ownership API', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns 403 PROPERTY_FORBIDDEN when another owner requests an existing property', async () => {
    mockUserLookup();
    vi.spyOn(PropertyModel, 'findById').mockResolvedValue({
      _id: PROPERTY_ID,
      ownerId: new mongoose.Types.ObjectId(OTHER_OWNER_ID),
    } as never);
    const token = jwt.sign({ sub: OWNER_ID, role: 'OWNER' }, env.JWT_SECRET, { expiresIn: '1h' });

    const response = await request(app)
      .get(`/api/v1/properties/${PROPERTY_ID}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe(ERROR_CODES.PROPERTY_FORBIDDEN);
  });
});
