import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

export * from './schema';
export type Db = NodePgDatabase<typeof schema>;
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
/** Anything queries can run on: the pool or a transaction. */
export type Executor = Db | Tx;

const g = globalThis as unknown as { __erpPool?: Pool; __erpDb?: Db };

/** Lazy, so `next build` works without a database; reused across hot reloads in dev. */
export function getDb(): Db {
  if (!g.__erpDb) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not set (see .env.example)');
    g.__erpPool = new Pool({ connectionString: url, max: 10 });
    g.__erpDb = drizzle(g.__erpPool, { schema });
  }
  return g.__erpDb;
}

export async function closeDb() {
  await g.__erpPool?.end();
  g.__erpPool = undefined;
  g.__erpDb = undefined;
}
