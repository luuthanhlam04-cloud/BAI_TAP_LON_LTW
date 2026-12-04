import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import app from '../../app';
import { env } from '../../config/env';
import { ERROR_CODES } from '../../utils/errorCodes';
import { UserModel } from '../users/user.model';
import * as contractService from './contract.service';

const OWNER_ID = '507f1f77bcf86cd799439011';
const TENANT_ID = '507f1f77bcf86cd799439012';
const ROOM_ID = '507f1f77bcf86cd799439013';
const CONTRACT_ID = '507f1f77bcf86cd799439014';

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

describe('Contract REST API Endpoints (Handbook §14, §15.1, §15.5, §16)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('GET /api/v1/health returns unified success envelope', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.timezone).toBe('Asia/Ho_Chi_Minh');
  });

  it('rejects unauthenticated requests with 401 AUTH_UNAUTHORIZED', async () => {
    const res = await request(app).get('/api/v1/contracts');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe(ERROR_CODES.AUTH_UNAUTHORIZED);
  });

  it('rejects expired JWT with 401 AUTH_TOKEN_EXPIRED and malformed sub with 401 AUTH_UNAUTHORIZED', async () => {
    const expiredToken = signToken(OWNER_ID, 'OWNER', '-10s');
    const res = await request(app)
      .get('/api/v1/contracts')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe(ERROR_CODES.AUTH_TOKEN_EXPIRED);

    const badSubToken = signToken('not-an-object-id', 'OWNER');
    const badSubRes = await request(app)
      .get('/api/v1/contracts')
      .set('Authorization', `Bearer ${badSubToken}`);

    expect(badSubRes.status).toBe(401);
    expect(badSubRes.body.error.code).toBe(ERROR_CODES.AUTH_UNAUTHORIZED);
  });

  it('returns 400 VALIDATION_ERROR for malformed JSON body instead of 500', async () => {
    const res = await request(app)
      .post('/api/v1/contracts')
      .set('Content-Type', 'application/json')
      .send('{"roomId": broken-json');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe(ERROR_CODES.VALIDATION_ERROR);
  });

  it('blocks TENANT calling Owner contract endpoints with 403 AUTH_FORBIDDEN', async () => {
    mockUserLookup({
      _id: new mongoose.Types.ObjectId(TENANT_ID),
      role: 'TENANT',
      isActive: true,
      mustChangePassword: false,
    });

    const token = signToken(TENANT_ID, 'TENANT');
    const res = await request(app)
      .post('/api/v1/contracts')
      .set('Authorization', `Bearer ${token}`)
      .send({});

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe(ERROR_CODES.AUTH_FORBIDDEN);
  });

  it('blocks TENANT with mustChangePassword=true from accessing business APIs (§15.1)', async () => {
    mockUserLookup({
      _id: new mongoose.Types.ObjectId(TENANT_ID),
      role: 'TENANT',
      isActive: true,
      mustChangePassword: true,
    });

    const token = signToken(TENANT_ID, 'TENANT');
    const res = await request(app)
      .get('/api/v1/tenant/contracts')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe(ERROR_CODES.AUTH_FORBIDDEN);
  });

  it('blocks deactivated user with 403 USER_INACTIVE', async () => {
    mockUserLookup({
      _id: new mongoose.Types.ObjectId(OWNER_ID),
      role: 'OWNER',
      isActive: false,
      mustChangePassword: false,
    });

    const token = signToken(OWNER_ID, 'OWNER');
    const res = await request(app)
      .get('/api/v1/contracts')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe(ERROR_CODES.USER_INACTIVE);
  });

  it('rejects NoSQL injection operators ($ne/$gt) and prototype pollution keys with 400 VALIDATION_ERROR', async () => {
    mockUserLookup({
      _id: new mongoose.Types.ObjectId(OWNER_ID),
      role: 'OWNER',
      isActive: true,
      mustChangePassword: false,
    });

    const token = signToken(OWNER_ID, 'OWNER');
    const res = await request(app)
      .post('/api/v1/contracts')
      .set('Authorization', `Bearer ${token}`)
      .send({
        roomId: { $ne: null },
        tenantId: TENANT_ID,
        startDate: '2026-12-01',
        depositAmount: 3000000,
        baseline: { electricityCurrent: 100, waterCurrent: 10 },
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe(ERROR_CODES.VALIDATION_ERROR);

    const protoRes = await request(app)
      .post('/api/v1/contracts')
      .set('Authorization', `Bearer ${token}`)
      .send({
        constructor: { prototype: { polluted: true } },
        roomId: ROOM_ID,
        tenantId: TENANT_ID,
        startDate: '2026-12-01',
        depositAmount: 3000000,
        baseline: { electricityCurrent: 100, waterCurrent: 10 },
      });

    expect(protoRes.status).toBe(400);
    expect(protoRes.body.error.code).toBe(ERROR_CODES.VALIDATION_ERROR);
  });

  it('POST /api/v1/contracts returns 201 Created and takes ownerId strictly from JWT', async () => {
    mockUserLookup({
      _id: new mongoose.Types.ObjectId(OWNER_ID),
      role: 'OWNER',
      isActive: true,
      mustChangePassword: false,
    });

    const createSpy = vi.spyOn(contractService, 'createContract').mockResolvedValue({
      id: CONTRACT_ID,
      roomId: ROOM_ID,
      tenantId: TENANT_ID,
      ownerId: OWNER_ID,
      status: 'ACTIVE',
      rentPrice: 3200000,
      electricityUnitPrice: 3500,
      waterUnitPrice: 25000,
      serviceFee: 150000,
      depositAmount: 3200000,
    });

    const token = signToken(OWNER_ID, 'OWNER');
    const res = await request(app)
      .post('/api/v1/contracts')
      .set('Authorization', `Bearer ${token}`)
      .send({
        roomId: ROOM_ID,
        tenantId: TENANT_ID,
        startDate: '2026-12-01',
        expectedEndDate: '2027-12-01',
        depositAmount: 3200000,
        baseline: {
          electricityCurrent: 1200,
          waterCurrent: 80,
        },
        note: 'Test contract',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe(CONTRACT_ID);
    expect(createSpy).toHaveBeenCalledWith(
      OWNER_ID,
      expect.objectContaining({ roomId: ROOM_ID, tenantId: TENANT_ID })
    );
  });

  it('PATCH /api/v1/contracts/:id/end validates ObjectId and calls endContract', async () => {
    mockUserLookup({
      _id: new mongoose.Types.ObjectId(OWNER_ID),
      role: 'OWNER',
      isActive: true,
      mustChangePassword: false,
    });

    const token = signToken(OWNER_ID, 'OWNER');
    const badIdRes = await request(app)
      .patch('/api/v1/contracts/invalid-id/end')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(badIdRes.status).toBe(400);

    vi.spyOn(contractService, 'endContract').mockResolvedValue({
      id: CONTRACT_ID,
      status: 'ENDED',
      actualEndDate: new Date().toISOString(),
    });

    const okRes = await request(app)
      .patch(`/api/v1/contracts/${CONTRACT_ID}/end`)
      .set('Authorization', `Bearer ${token}`)
      .send({ note: 'Đã bàn giao phòng' });

    expect(okRes.status).toBe(200);
    expect(okRes.body.success).toBe(true);
    expect(okRes.body.data.status).toBe('ENDED');
  });

  it('GET /api/v1/tenant/contracts returns tenant historical contracts scoped to JWT sub', async () => {
    mockUserLookup({
      _id: new mongoose.Types.ObjectId(TENANT_ID),
      role: 'TENANT',
      isActive: true,
      mustChangePassword: false,
    });

    const listSpy = vi.spyOn(contractService, 'listTenantContracts').mockResolvedValue({
      items: [{ id: CONTRACT_ID, status: 'ACTIVE' }],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });

    const token = signToken(TENANT_ID, 'TENANT');
    const res = await request(app)
      .get('/api/v1/tenant/contracts?page=1&limit=10')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.meta).toEqual({ page: 1, limit: 10, total: 1, totalPages: 1 });
    expect(listSpy).toHaveBeenCalledWith(TENANT_ID, { page: 1, limit: 10 });
  });
});
