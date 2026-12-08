import { env } from './config/env';
import { connectDatabase, disconnectDatabase } from './config/database';
import app from './app';

async function bootstrap() {
  try {
    await connectDatabase(env.MONGODB_URI);
    console.log('[DB] MongoDB connected');

    const server = app.listen(env.PORT, () => {
      console.log(`[Server] Listening on http://localhost:${env.PORT}/api/v1`);
    });

    const shutdown = async (signal: string) => {
      console.log(`[Server] Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => void shutdown('SIGINT'));
    process.on('SIGTERM', () => void shutdown('SIGTERM'));
    process.on('unhandledRejection', (reason) => {
      console.error('[Server] Unhandled Rejection:', reason);
    });
  } catch (err) {
    console.error('[Server] Bootstrap failed:', err);
    process.exit(1);
  }
}

bootstrap();
