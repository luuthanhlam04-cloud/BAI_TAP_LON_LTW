import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import app from '../../app';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import { ERROR_CODES } from '../../utils/errorCodes';
import { PaymentModel } from '../payments/payment.model';
import { UserModel } from '../users/user.model';
import { InvoiceModel } from './invoice.model';
import * as tenantInvoiceService from './tenantInvoice.service';
import { isInvoiceOverdue, getTenantInvoiceById } from './tenantInvoice.service';

const TENANT_ID = '507f1f77bcf86cd799439012';
const OTHER_TENANT_ID = '507f1f77bcf86cd799439099';
const OWNER_ID = '507f1f77bcf86cd799439011';
const INVOICE_ID = '507f1f77bcf86cd799439013';

function signToken(sub: string, role: 'OWNER' | 'TENANT') {
  return jwt.sign({ sub, role }, env.JWT_SECRET, { expiresIn: '1h' });
}

function mockUserLookup(user: Record<string, unknown> | null) {
  const chain = {
    select: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(user),
  };
  vi.spyOn(UserModel, 'findById').mockReturnValue(chain as never);
}

describe('Tenant Invoice Overdue Logic (Handbook §8.5 & §35.3)', () => {
  it('returns true only when status is UNPAID and dueDate < today in Asia/Ho_Chi_Minh', () => {
    const now = new Date('2026-12-06T05:00:00.000Z'); // 2026-12-06 12:00 VN
    const yesterdayDue = new Date('2026-12-04T17:00:00.000Z'); // 2026-12-05 00:00 VN
    const todayDue = new Date('2026-12-05T17:00:00.000Z'); // 2026-12-06 00:00 VN
    const tomorrowDue = new Date('2026-12-06T17:00:00.000Z'); // 2026-12-07 00:00 VN

    expect(isInvoiceOverdue('UNPAID', yesterdayDue, now)).toBe(true);
    expect(isInvoiceOverdue('UNPAID', todayDue, now)).toBe(false);
    expect(isInvoiceOverdue('UNPAID', tomorrowDue, now)).toBe(false);
    expect(isInvoiceOverdue('PAID', yesterdayDue, now)).toBe(false);
  });
});

describe('Tenant Invoice Service (Handbook §7.2, §8.7, §33)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('throws 403 AUTH_FORBIDDEN when tenant views another tenant invoice', async () => {
    const chain = {
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue({
        _id: new mongoose.Types.ObjectId(INVOICE_ID),
        tenantId: new mongoose.Types.ObjectId(OTHER_TENANT_ID),
        status: 'UNPAID',
        dueDate: new Date(),
      }),
    };
    vi.spyOn(InvoiceModel, 'findById').mockReturnValue(chain as never);

    await expect(getTenantInvoiceById(TENANT_ID, INVOICE_ID)).rejects.toMatchObject<
      Partial<AppError>
    >({
      status: 403,
      code: ERROR_CODES.AUTH_FORBIDDEN,
    });
  });

  it('attaches payment summary when invoice is PAID', async () => {
    const invoiceObj = {
      _id: new mongoose.Types.ObjectId(INVOICE_ID),
      tenantId: new mongoose.Types.ObjectId(TENANT_ID),
      status: 'PAID',
      dueDate: new Date('2026-12-01T00:00:00.000Z'),
      totalAmount: 3485000,
    };
    const invChain = {
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(invoiceObj),
    };
    vi.spyOn(InvoiceModel, 'findById').mockReturnValue(invChain as never);

    const payChain = {
      select: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue({
        _id: new mongoose.Types.ObjectId('507f1f77bcf86cd799439014'),
        amount: 3485000,
        method: 'BANK_TRANSFER',
        paidAt: new Date('2026-12-02T03:00:00.000Z'),
      }),
    };
    vi.spyOn(PaymentModel, 'findOne').mockReturnValue(payChain as never);

    const result = await getTenantInvoiceById(TENANT_ID, INVOICE_ID);
    expect(result.isOverdue).toBe(false);
    expect(result.payment).toMatchObject({
      amount: 3485000,
      method: 'BANK_TRANSFER',
    });
  });
});

describe('Tenant Invoice REST API Endpoints (Handbook §15.1, §15.7, §28)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects unauthenticated request with 401 AUTH_UNAUTHORIZED', async () => {
    const res = await request(app).get('/api/v1/tenant/invoices');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe(ERROR_CODES.AUTH_UNAUTHORIZED);
  });

  it('blocks OWNER calling /api/v1/tenant/invoices with 403 AUTH_FORBIDDEN', async () => {
    mockUserLookup({
      _id: new mongoose.Types.ObjectId(OWNER_ID),
      role: 'OWNER',
      isActive: true,
      mustChangePassword: false,
    });

    const token = signToken(OWNER_ID, 'OWNER');
    const res = await request(app)
      .get('/api/v1/tenant/invoices')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe(ERROR_CODES.AUTH_FORBIDDEN);
  });

  it('blocks TENANT with mustChangePassword=true with 403 AUTH_FORBIDDEN', async () => {
    mockUserLookup({
      _id: new mongoose.Types.ObjectId(TENANT_ID),
      role: 'TENANT',
      isActive: true,
      mustChangePassword: true,
    });

    const token = signToken(TENANT_ID, 'TENANT');
    const res = await request(app)
      .get('/api/v1/tenant/invoices')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe(ERROR_CODES.AUTH_FORBIDDEN);
  });

  it('returns 200 with paginated tenant invoices', async () => {
    mockUserLookup({
      _id: new mongoose.Types.ObjectId(TENANT_ID),
      role: 'TENANT',
      isActive: true,
      mustChangePassword: false,
    });

    vi.spyOn(tenantInvoiceService, 'listTenantInvoices').mockResolvedValue({
      items: [{ id: INVOICE_ID, period: '2026-11', status: 'UNPAID', isOverdue: true }] as never,
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });

    const token = signToken(TENANT_ID, 'TENANT');
    const res = await request(app)
      .get('/api/v1/tenant/invoices?page=1&limit=10')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta).toEqual({ page: 1, limit: 10, total: 1, totalPages: 1 });
  });

  it('returns 400 VALIDATION_ERROR for invalid invoice id param', async () => {
    mockUserLookup({
      _id: new mongoose.Types.ObjectId(TENANT_ID),
      role: 'TENANT',
      isActive: true,
      mustChangePassword: false,
    });

    const token = signToken(TENANT_ID, 'TENANT');
    const res = await request(app)
      .get('/api/v1/tenant/invoices/not-an-object-id')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe(ERROR_CODES.VALIDATION_ERROR);
  });
});
