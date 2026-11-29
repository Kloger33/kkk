/**
 * Database connection.
 *
 * - Production / preview with Neon connected: uses DATABASE_URL (set automatically by the
 *   Vercel Neon integration) over Neon's serverless HTTP driver.
 * - Local development, tests, or a deployment without DATABASE_URL: an in-process Postgres
 *   (PGlite). Data then lives only as long as the process, so it is for trying things out only.
 *
 * Everything else in the backend talks to the database through `query()` below, so the
 * rest of the code is the same either way.
 */
import { neon } from '@neondatabase/serverless';

type Row = Record<string, unknown>;
type QueryFn = <T = Row>(text: string, params?: unknown[]) => Promise<T[]>;

let impl: QueryFn | null = null;
let implName = 'not connected';

function connectionString(): string | undefined {
  // The Vercel Neon integration sets DATABASE_URL; older setups use POSTGRES_URL.
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || undefined;
}

async function getImpl(): Promise<QueryFn> {
  if (impl) return impl;

  const url = connectionString();
  if (url) {
    const sql = neon(url);
    impl = (async <T>(text: string, params: unknown[] = []) =>
      (await sql.query(text, params)) as unknown as T[]) as QueryFn;
    implName = 'Neon Postgres';
    return impl;
  }

  if (process.env.NODE_ENV === 'production' && process.env.REQUIRE_DATABASE_URL === 'true') {
    throw new Error('[DB] DATABASE_URL is not set. Connect the Neon database in Vercel > Storage.');
  }

  const { PGlite } = await import('@electric-sql/pglite');
  const dataDir = process.env.PGLITE_DATA_DIR; // e.g. ./data/pglite to keep data between local restarts
  const pg = dataDir ? new PGlite(dataDir) : new PGlite();
  impl = (async <T>(text: string, params: unknown[] = []) =>
    (await pg.query(text, params)).rows as T[]) as QueryFn;
  implName = dataDir ? 'Local Postgres (PGlite, saved to disk)' : 'Temporary Postgres (PGlite, in memory)';
  if (process.env.NODE_ENV === 'production') {
    console.warn('[DB] DATABASE_URL not set: using a temporary in-memory database. Data will not persist.');
  }
  return impl;
}

/** Run one SQL statement with $1, $2 ... parameters and return the rows. */
export async function query<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  const run = await getImpl();
  return run<T>(text, params);
}

/** First row or undefined. */
export async function queryOne<T = Row>(text: string, params: unknown[] = []): Promise<T | undefined> {
  const rows = await query<T>(text, params);
  return rows[0];
}

export function databaseName(): string {
  return implName;
}
