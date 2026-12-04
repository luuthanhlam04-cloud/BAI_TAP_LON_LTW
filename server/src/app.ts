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

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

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

// 404 & Centralized Error Handler
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
