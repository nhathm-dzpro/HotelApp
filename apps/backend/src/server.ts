import app from './app';
import { env } from './config/env';
import { disconnectDatabase, testDatabaseConnection } from './config/prisma';

async function bootstrap() {
  try {
    await testDatabaseConnection();
  } catch (err) {
    console.warn('[DB] Warning: Could not connect to MySQL on startup:', (err as Error).message);
  }

  const server = app.listen(env.PORT, () => {
    console.log(`[SERVER] Hotel Booking API listening on http://localhost:${env.PORT}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`[SERVER] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap();
