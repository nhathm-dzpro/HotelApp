import mysql from 'mysql2/promise';
import { env } from './env';

export const dbPool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: '+00:00',
});

export async function testDatabaseConnection(): Promise<void> {
  const connection = await dbPool.getConnection();
  try {
    await connection.ping();
    console.log('[DB] Connected to MySQL successfully');
  } finally {
    connection.release();
  }
}
