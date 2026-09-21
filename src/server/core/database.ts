/** Connection factory for server/CLI use. Callers own pool.end(); no connection until first query.
 * Bounded pool and timeouts prevent a stalled database consuming connections indefinitely.
 */
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";
export function createDatabase(connectionString: string) {
  const pool = new Pool({
    connectionString,
    max: 4,
    connectionTimeoutMillis: 3000,
    idleTimeoutMillis: 10000,
    statement_timeout: 5000,
  });
  // An idle socket error must not crash the process or print credentials from a driver error.
  pool.on("error", () => {
    console.error("database_idle_connection_error");
  });
  return { pool, db: drizzle(pool, { schema }) };
}
