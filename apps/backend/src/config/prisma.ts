import { PrismaClient } from '@prisma/client';
import { env } from './env';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['query', 'warn', 'error'] : ['error'],
  });

if (env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export async function testDatabaseConnection(): Promise<void> {
  await prisma.$queryRaw`SELECT 1`;
  console.log('[DB] Connected to MySQL via Prisma successfully');
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}
