import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import app from '../../app';
import { env } from '../../config/env';
import { ERROR_CODES } from '../../utils/errorCodes';
import { UserModel } from '../users/user.model';
import * as paymentService from './payment.service';

const OWNER_ID = '507f1f77bcf86cd799439011';
const TENANT_ID = '507f1f77bcf86cd799439012';
const INVOICE_ID = '507f1f77bcf86cd799439013';
const PAYMENT_ID = '507f1f77bcf86cd799439014';

function signToken(sub: string, role: 'OWNER' | 'TENANT', expiresIn: string = '1h') {
  return jwt.sign({ sub, role }, env.JWT_SECRET, {
    expiresIn: expiresIn as jwt.SignOptions['expiresIn'],
  });
}

function mockUserLookup(user: Record<string, unknown> | null) {
  const chain = {
    select: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(user),
  };
  vi.spyOn(UserModel, 'findById').mockReturnValue(chain as never);
}

describe('Payment REST API Endpoints (Handbook §14, §15.8, §16, §50.5)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects unauthenticated requests with 401 AUTH_UNAUTHORIZED', async () => {
    const res = await request(app).get('/api/v1/payments');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe(ERROR_CODES.AUTH_UNAUTHORIZED);
  });

  it('blocks TENANT calling Owner payment endpoints with 403 AUTH_FORBIDDEN', async () => {
    mockUserLookup({
      _id: new mongoose.Types.ObjectId(TENANT_ID),
      role: 'TENANT',
      isActive: true,
      mustChangePassword: false,
    });

    const token = signToken(TENANT_ID, 'TENANT');
    const res = await request(app)
      .post(`/api/v1/invoices/${INVOICE_ID}/payments`)
      .set('Authorization', `Bearer ${token}`)
      .send({ method: 'CASH' });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe(ERROR_CODES.AUTH_FORBIDDEN);
  });

  it('blocks MongoDB operator ($gt) in request body with 400 VALIDATION_ERROR', async () => {
    mockUserLookup({
      _id: new mongoose.Types.ObjectId(OWNER_ID),
      role: 'OWNER',
      isActive: true,
      mustChangePassword: false,
    });

    const token = signToken(OWNER_ID, 'OWNER');
    const res = await request(app)
      .post(`/api/v1/invoices/${INVOICE_ID}/payments`)
      .set('Authorization', `Bearer ${token}`)
      .send({ method: 'CASH', note: { $gt: '' } });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe(ERROR_CODES.VALIDATION_ERROR);
  });

  it('returns 201 when Owner records payment successfully', async () => {
    mockUserLookup({
      _id: new mongoose.Types.ObjectId(OWNER_ID),
      role: 'OWNER',
      isActive: true,
      mustChangePassword: false,
    });

    vi.spyOn(paymentService, 'recordPayment').mockResolvedValue({
      id: PAYMENT_ID,
      invoiceId: INVOICE_ID,
      ownerId: OWNER_ID,
      amount: 3485000,
      method: 'BANK_TRANSFER',
    } as never);

    const token = signToken(OWNER_ID, 'OWNER');
    const res = await request(app)
      .post(`/api/v1/invoices/${INVOICE_ID}/payments`)
      .set('Authorization', `Bearer ${token}`)
      .send({ method: 'BANK_TRANSFER', note: 'Chuyển khoản tháng 11' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe(PAYMENT_ID);
  });

  it('returns 200 with pagination meta on GET /api/v1/payments', async () => {
    mockUserLookup({
      _id: new mongoose.Types.ObjectId(OWNER_ID),
      role: 'OWNER',
      isActive: true,
      mustChangePassword: false,
    });

    vi.spyOn(paymentService, 'listOwnerPayments').mockResolvedValue({
      items: [{ id: PAYMENT_ID, amount: 3485000, method: 'CASH' }] as never,
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });

    const token = signToken(OWNER_ID, 'OWNER');
    const res = await request(app)
      .get('/api/v1/payments?page=1&limit=10')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.meta).toEqual({ page: 1, limit: 10, total: 1, totalPages: 1 });
  });
});
