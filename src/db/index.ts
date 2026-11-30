import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const globalForDb = globalThis as typeof globalThis & {
  __chefodigowaPool?: Pool;
};

function getPool(): Pool {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }

  if (!globalForDb.__chefodigowaPool) {
    globalForDb.__chefodigowaPool = new Pool({ connectionString: databaseUrl });
  }
  return globalForDb.__chefodigowaPool;
}

function createDb(pool: Pool) {
  return drizzle(pool);
}

type Db = ReturnType<typeof createDb>;

let cachedDb: Db | undefined;

function getDb(): Db {
  if (!cachedDb) cachedDb = createDb(getPool());
  return cachedDb;
}

/**
 * Lazy proxies keep builds working without a database. The connection is only
 * opened when a query is actually made.
 */
export const pool = new Proxy({} as Pool, {
  get(_target, property, receiver) {
    const instance = getPool();
    const value = Reflect.get(instance, property, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export const db = new Proxy({} as Db, {
  get(_target, property, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance, property, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
