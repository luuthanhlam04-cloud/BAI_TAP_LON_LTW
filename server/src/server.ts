import mongoose from 'mongoose';
import dotenv from 'dotenv';
import app from './app';

dotenv.config();

const PORT = Number(process.env.PORT) || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/boarding_house';

async function bootstrap() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('[DB] MongoDB connected');

    app.listen(PORT, () => {
      console.log(`[Server] Listening on http://localhost:${PORT}/api/v1`);
    });
  } catch (err) {
    console.error('[Server] Bootstrap failed:', err);
    process.exit(1);
  }
}

bootstrap();