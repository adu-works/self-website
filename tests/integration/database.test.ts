/** Real PostgreSQL checks. Only the project-owned self_test database is allowed; no arbitrary env URL.
 * Migrations run twice to prove replay is safe; transaction rollback is checked with actual SQL.
 */
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parseServerEnv, validDatabaseUrl } from "../../src/server/core/env";
const values = parseEnv(readFileSync(".local/test.env", "utf8"));
const env = parseServerEnv(values);
const migration = values.MIGRATION_DATABASE_URL;
if (!migration || !validDatabaseUrl(migration, "self_migrator", true))
  throw new Error("Invalid isolated test migration connection");
for (const value of [env.databaseUrl, migration]) {
  const url = new URL(value);
  if (
    url.hostname !== "127.0.0.1" ||
    url.port !== "55439" ||
    url.pathname !== "/self_test"
  )
    throw new Error("Refusing a non-project test database");
}
const owner = new Pool({
  connectionString: migration,
  max: 1,
  connectionTimeoutMillis: 3000,
});
const runtime = new Pool({
  connectionString: env.databaseUrl,
  max: 1,
  connectionTimeoutMillis: 3000,
});
beforeAll(async () => {
  await migrate(drizzle(owner), { migrationsFolder: "drizzle" });
});
afterAll(async () => {
  await Promise.all([owner.end(), runtime.end()]);
});
describe("real database boundary", () => {
  it("replays migrations without duplicate sentinel rows", async () => {
    await migrate(drizzle(owner), { migrationsFolder: "drizzle" });
    expect(
      (await runtime.query("SELECT id FROM app_private.installation")).rows,
    ).toEqual([{ id: 1 }]);
  });
  it("runtime cannot insert, delete, create tables or read migration history", async () => {
    for (const sql of [
      "INSERT INTO app_private.installation(id) VALUES (1)",
      "DELETE FROM app_private.installation",
      "CREATE TABLE app_private.forbidden(id int)",
      "CREATE TABLE public.forbidden(id int)",
      "SELECT * FROM drizzle.__drizzle_migrations",
    ]) {
      await expect(runtime.query(sql)).rejects.toMatchObject({ code: "42501" });
    }
  });
  it("runtime has no elevated role and sentinel has RLS enabled", async () => {
    const role = await runtime.query(
      "SELECT rolsuper, rolcreatedb, rolcreaterole, rolbypassrls FROM pg_roles WHERE rolname=current_user",
    );
    expect(role.rows[0]).toEqual({
      rolsuper: false,
      rolcreatedb: false,
      rolcreaterole: false,
      rolbypassrls: false,
    });
    expect(
      (
        await owner.query(
          "SELECT relrowsecurity FROM pg_class WHERE oid='app_private.installation'::regclass",
        )
      ).rows[0].relrowsecurity,
    ).toBe(true);
  });
  it("failed transactions restore the prior row and enforce singleton constraint", async () => {
    const client = await owner.connect();
    try {
      await client.query("BEGIN");
      await client.query("DELETE FROM app_private.installation");
      await expect(
        client.query("INSERT INTO app_private.installation(id) VALUES (2)"),
      ).rejects.toMatchObject({ code: "23514" });
    } finally {
      await client.query("ROLLBACK");
      client.release();
    }
    expect(
      (await runtime.query("SELECT id FROM app_private.installation")).rows,
    ).toEqual([{ id: 1 }]);
  });
});
