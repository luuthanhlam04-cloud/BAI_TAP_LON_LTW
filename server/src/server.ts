import { env } from './config/env';
import { connectDatabase } from './config/database';
import app from './app';

async function bootstrap() {
  try {
    await connectDatabase(env.MONGODB_URI);
    console.log('[DB] MongoDB connected');

    app.listen(env.PORT, () => {
      console.log(`[Server] Listening on http://localhost:${env.PORT}/api/v1`);
    });
  } catch (err) {
    console.error('[Server] Bootstrap failed:', err);
    process.exit(1);
  }
}

bootstrap();
