import { Pool } from 'pg';

const globalForDb = globalThis as typeof globalThis & {
  porterDbPool?: Pool;
};

export function getDbPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not configured.');
  }

  if (!globalForDb.porterDbPool) {
    globalForDb.porterDbPool = new Pool({
      connectionString,
      max: 2,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 5_000,
    });
  }

  return globalForDb.porterDbPool;
}

export function apiError(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}

export function logApiError(context: string, error: unknown): Response {
  const errorName = error instanceof Error ? error.name : 'UnknownError';
  console.error(`[porter-api] ${context} failed (${errorName}).`);
  return apiError('The Porter service is temporarily unavailable.', 503);
}
