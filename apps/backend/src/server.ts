import app from './app';
import { env } from './config/env';
import { testDatabaseConnection } from './config/db';

async function bootstrap() {
  try {
    await testDatabaseConnection();
  } catch (err) {
    console.warn('[DB] Warning: Could not connect to MySQL on startup:', (err as Error).message);
  }

  app.listen(env.PORT, () => {
    console.log(`[SERVER] Hotel Booking API listening on http://localhost:${env.PORT}`);
  });
}

bootstrap();
