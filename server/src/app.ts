import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { notFoundHandler } from './middlewares/notFound';
import { errorHandler } from './middlewares/errorHandler';
import {
  ownerContractRouter,
  tenantContractRouter,
} from './modules/contracts/contract.route';
<<<<<<< HEAD
import { boDinhTuyenHoaDonChuNha } from './modules/invoices/invoice.route';
import { boDinhTuyenChiSo } from './modules/meter-readings/meter.route';
=======
import { tenantInvoiceRouter } from './modules/invoices/tenantInvoice.route';
import { paymentRouter, invoicePaymentRouter } from './modules/payments/payment.route';
>>>>>>> f4efdc5 (feat: wire tenant portal & payment routes, reducers and align invoice model)

const app = express();

// Behind Render/reverse proxy in production so express-rate-limit sees real client IP
if (env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Health check
app.get('/api/v1/health', (_req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'OK',
    data: {
      uptime: process.uptime(),
      env: env.NODE_ENV,
      timezone: 'Asia/Ho_Chi_Minh',
    },
  });
});

// Module routes (Tech Lead — Contract Management)
app.use('/api/v1/contracts', ownerContractRouter);
app.use('/api/v1/tenant/contracts', tenantContractRouter);

<<<<<<< HEAD
// Gắn API ghi chỉ số và hóa đơn trước middleware xử lý đường dẫn không tồn tại.
app.use('/api/v1/meter-readings', boDinhTuyenChiSo);
app.use('/api/v1/invoices', boDinhTuyenHoaDonChuNha);
=======
// Tenant Portal & Payment routes (Thành viên 5)
app.use('/api/v1/tenant/invoices', tenantInvoiceRouter);
app.use('/api/v1/payments', paymentRouter);
app.use('/api/v1/invoices', invoicePaymentRouter);
>>>>>>> f4efdc5 (feat: wire tenant portal & payment routes, reducers and align invoice model)

// 404 & Centralized Error Handler
app.use(notFoundHandler);
app.use(errorHandler);

export default app;

