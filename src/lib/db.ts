import { Pool } from "pg";
import { env } from "cloudflare:workers";

type WorkerDatabaseBindings = { HYPERDRIVE?: { connectionString?: string } };
const workerBindings = env as unknown as WorkerDatabaseBindings;
const connectionString = process.env.DATABASE_URL || workerBindings.HYPERDRIVE?.connectionString;
const usingHyperdrive = !process.env.DATABASE_URL && Boolean(workerBindings.HYPERDRIVE?.connectionString);

declare global {
  var erpPostgresPool: Pool | undefined;
}

export const db = globalThis.erpPostgresPool ?? new Pool({
  connectionString,
  max: 5,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: connectionString ? 10_000 : 1_200,
  ...(usingHyperdrive ? {} : connectionString ? { ssl: { rejectUnauthorized: true } } : {}),
});

if (process.env.NODE_ENV !== "production") globalThis.erpPostgresPool = db;
