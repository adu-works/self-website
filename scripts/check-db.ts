/** Private readiness probe: verifies the migration and unprivileged runtime, without exposing DB details over HTTP. */
import { createDatabase } from "../src/server/core/database";
import { installation } from "../src/server/core/schema";
import { cliEnvironment } from "./environment";
async function main() {
  const { pool, db } = createDatabase(cliEnvironment().databaseUrl);
  try {
    const rows = await db.select({ id: installation.id }).from(installation);
    if (rows.length !== 1 || rows[0].id !== 1)
      throw new Error("Missing migration");
    const role = await pool.query<{ elevated: boolean }>(
      "SELECT (rolsuper OR rolcreatedb OR rolcreaterole OR rolbypassrls) AS elevated FROM pg_roles WHERE rolname=current_user",
    );
    if (role.rows[0]?.elevated !== false) throw new Error("Elevated runtime");
    console.log("Database ready: migration present; runtime role restricted.");
  } finally {
    await pool.end();
  }
}
main().catch(() => {
  console.error(
    "Database not ready. Verify environment, role grants, and migrations. Details omitted.",
  );
  process.exitCode = 1;
});
