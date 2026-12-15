import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString && process.env.NODE_ENV === "production") {
  throw new Error("DATABASE_URL não está configurada.");
}

declare global {
  // eslint-disable-next-line no-var
  var erpPostgresPool: Pool | undefined;
}

export const db = globalThis.erpPostgresPool ?? new Pool({
  connectionString,
  max: 5,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  ssl: connectionString ? { rejectUnauthorized: true } : undefined,
});

if (process.env.NODE_ENV !== "production") globalThis.erpPostgresPool = db;
