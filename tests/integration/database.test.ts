import { consumeLoginAttempt } from "../../src/server/auth/login-limit";
import { createAuthHandlers } from "../../src/server/auth/http";
/** Real PostgreSQL checks. Only the project-owned self_test database is allowed; no arbitrary env URL.
 * Migrations run twice to prove replay is safe; transaction rollback is checked with actual SQL.
 */
import { createSessionService, hashToken } from "../../src/server/auth/session";
import { createSessionStore } from "../../src/server/auth/session-store";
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

/** Uses the same guarded self_test pools above; never a dev or remote database. */
describe("persistent owner sessions", () => {
  const subject = "33333333-3333-4333-8333-333333333333";
  function setup() {
    let time = new Date("2026-09-22T12:00:00Z");
    const store = createSessionStore(runtime);
    const service = createSessionService({
      store,
      verifyIdentity: async () => ({ subject }),
      ownerSubject: subject,
      origin: "https://example.com",
      now: () => time,
    });
    return {
      service,
      store,
      advance: (value: Date) => {
        time = value;
      },
    };
  }
  async function clean(hash: string) {
    await owner.query("DELETE FROM app_private.sessions WHERE token_hash=$1", [
      hash,
    ]);
  }
  it("persists digests and revocation across service instances, allowing no runtime identity/expiry edits", async () => {
    const { service } = setup();
    const created = await service.create("test-only-proof");
    const hash = hashToken(created.token);
    try {
      const row = (
        await owner.query(
          "SELECT * FROM app_private.sessions WHERE token_hash=$1",
          [hash],
        )
      ).rows[0];
      expect(row.csrf_hash).toBe(hashToken(created.csrfToken));
      expect(JSON.stringify(row)).not.toContain(created.token);
      expect(await setup().service.authenticate(created.token)).toEqual({
        subject,
      });
      for (const sql of [
        "UPDATE app_private.sessions SET expires_at=expires_at + interval '1 minute' WHERE token_hash=$1",
        "UPDATE app_private.sessions SET subject='44444444-4444-4444-8444-444444444444' WHERE token_hash=$1",
        "DELETE FROM app_private.sessions WHERE token_hash=$1",
      ])
        await expect(runtime.query(sql, [hash])).rejects.toMatchObject({
          code: "42501",
        });
      const request = {
        token: created.token,
        csrfToken: created.csrfToken,
        method: "POST",
        origin: "https://example.com",
      };
      await service.logout(request);
      // Repeated concurrent storage revocation is idempotent; repeated HTTP logout is F01b.
      await Promise.all([
        setup().store.revoke(hash, new Date("2026-09-22T12:00:00Z")),
        setup().store.revoke(hash, new Date("2026-09-22T12:00:00Z")),
      ]);
      await expect(setup().service.authenticate(created.token)).rejects.toThrow(
        "UNAUTHENTICATED",
      );
      const restore = await runtime.query(
        "UPDATE app_private.sessions SET revoked_at=NULL WHERE token_hash=$1",
        [hash],
      );
      expect(restore.rowCount).toBe(0);
      expect(
        (
          await owner.query(
            "SELECT revoked_at FROM app_private.sessions WHERE token_hash=$1",
            [hash],
          )
        ).rows[0].revoked_at,
      ).not.toBeNull();
    } finally {
      await clean(hash);
    }
  });
  it("rejects expiry at exact boundary using persisted data", async () => {
    const { service, advance } = setup();
    const created = await service.create("test-only-proof");
    try {
      advance(created.expiresAt);
      await expect(service.authenticate(created.token)).rejects.toThrow(
        "UNAUTHENTICATED",
      );
    } finally {
      await clean(hashToken(created.token));
    }
  });
  it("enforces digest/lifetime constraints and RLS; PUBLIC has no table access", async () => {
    const { service } = setup();
    const created = await service.create("test-only-proof");
    const hash = hashToken(created.token);
    try {
      await expect(
        owner.query(
          "UPDATE app_private.sessions SET expires_at=created_at WHERE token_hash=$1",
          [hash],
        ),
      ).rejects.toMatchObject({ code: "23514" });
      await expect(
        owner.query(
          "UPDATE app_private.sessions SET csrf_hash='raw-token' WHERE token_hash=$1",
          [hash],
        ),
      ).rejects.toMatchObject({ code: "23514" });
      const flags = await owner.query(
        "SELECT relrowsecurity FROM pg_class WHERE oid='app_private.sessions'::regclass",
      );
      expect(flags.rows[0].relrowsecurity).toBe(true);
      const grants = await owner.query(
        "SELECT 1 FROM pg_class c CROSS JOIN LATERAL aclexplode(c.relacl) a WHERE c.oid='app_private.sessions'::regclass AND a.grantee=0",
      );
      expect(grants.rowCount).toBe(0);
    } finally {
      await clean(hash);
    }
  });
});

describe("browser auth persistence and shared login limit", () => {
  it("allows only ten concurrent attempts and resets using database time", async () => {
    await owner.query(
      "UPDATE app_private.login_limit SET attempts=0, window_started_at=clock_timestamp() WHERE id=1",
    );
    try {
      const results = await Promise.all(
        Array.from({ length: 20 }, () => consumeLoginAttempt(runtime)),
      );
      expect(results.filter(Boolean)).toHaveLength(10);
      await owner.query(
        "UPDATE app_private.login_limit SET window_started_at=clock_timestamp()-interval '11 minutes' WHERE id=1",
      );
      expect(await consumeLoginAttempt(runtime)).toBe(true);
      await expect(
        runtime.query("DELETE FROM app_private.login_limit"),
      ).rejects.toMatchObject({ code: "42501" });
    } finally {
      await owner.query(
        "UPDATE app_private.login_limit SET attempts=0, window_started_at='1970-01-01T00:00:00Z' WHERE id=1",
      );
    }
  });
  it("issues cookie, reads session, revokes on logout and denies replay with real storage", async () => {
    const subject = "55555555-5555-4555-8555-555555555555";
    const session = createSessionService({
      store: createSessionStore(runtime),
      verifyIdentity: async () => ({ subject }),
      ownerSubject: subject,
      origin: "https://example.com",
    });
    const handlers = createAuthHandlers({
      origin: "https://example.com",
      secure: true,
      session,
      consumeAttempt: async () => true,
    });
    const headers = {
      origin: "https://example.com",
      "content-type": "application/json",
      "x-auth-request": "1",
    };
    const response = await handlers.login(
      new Request("https://example.com/api/auth/login", {
        method: "POST",
        headers,
        body: JSON.stringify({
          email: "owner@example.com",
          password: "test-only",
        }),
      }),
    );
    expect(response.status).toBe(200);
    const cookies = response.headers.getSetCookie().map((v) => v.split(";")[0]);
    const token = cookies[0].split("=")[1],
      csrf = cookies[1].split("=")[1];
    try {
      const current = () =>
        handlers.current(
          new Request("https://example.com/api/auth/session", {
            headers: { cookie: cookies.join("; ") },
          }),
        );
      expect((await current()).status).toBe(200);
      const logout = await handlers.logout(
        new Request("https://example.com/api/auth/logout", {
          method: "POST",
          headers: {
            ...headers,
            cookie: cookies.join("; "),
            "x-csrf-token": csrf,
          },
        }),
      );
      expect(logout.status).toBe(200);
      expect((await current()).status).toBe(401);
    } finally {
      await owner.query(
        "DELETE FROM app_private.sessions WHERE token_hash=$1",
        [hashToken(token)],
      );
    }
  });
});
