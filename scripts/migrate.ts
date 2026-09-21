/** Deployment CLI only; migrations never run on web requests or application startup.
 * Separate migration credentials can be removed from the web runtime after deployment.
 */
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { migrationUrl } from "./environment";
async function main() {
  const pool = new Pool({
    connectionString: migrationUrl(),
    max: 1,
    connectionTimeoutMillis: 3000,
    statement_timeout: 30000,
  });
  try {
    const client = await pool.connect();
    try {
      // A session lock serializes two deployment runners; both lock and migration use this client.
      await client.query("SELECT pg_advisory_lock(41000)");
      try {
        await migrate(drizzle(client), { migrationsFolder: "drizzle" });
      } finally {
        await client.query("SELECT pg_advisory_unlock(41000)");
      }
    } finally {
      client.release();
    }
    console.log("Reviewed migrations applied.");
  } finally {
    await pool.end();
  }
}
main().catch(() => {
  console.error(
    "Migration failed; inspect configuration and reviewed SQL. Connection details omitted.",
  );
  process.exitCode = 1;
});
