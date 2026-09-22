/** Private installation marker and F01a session storage; no content or commerce tables.
 * A singleton makes readiness distinguish an empty database from an applied migration.
 */
import { sql } from "drizzle-orm";
import {
  pgSchema,
  smallint,
  timestamp,
  check,
  text,
  uuid,
  index,
} from "drizzle-orm/pg-core";
export const privateSchema = pgSchema("app_private");
export const installation = privateSchema
  .table(
    "installation",
    {
      id: smallint("id").primaryKey(),
      createdAt: timestamp("created_at", { withTimezone: true })
        .defaultNow()
        .notNull(),
    },
    (table) => [check("installation_singleton", sql`${table.id} = 1`)],
  )
  .enableRLS();

/** Server sessions store SHA-256 digests only; SQL grants allow revocation but not identity/expiry edits.
 * One-hour absolute lifetime; clock and issuance rules live in auth/session.ts.
 */
export const sessions = privateSchema
  .table(
    "sessions",
    {
      tokenHash: text("token_hash").primaryKey(),
      csrfHash: text("csrf_hash").notNull(),
      subject: uuid("subject").notNull(),
      createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
      expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
      revokedAt: timestamp("revoked_at", { withTimezone: true }),
    },
    (table) => [
      check("session_token_hash", sql`${table.tokenHash} ~ '^[a-f0-9]{64}$'`),
      check("session_csrf_hash", sql`${table.csrfHash} ~ '^[a-f0-9]{64}$'`),
      check(
        "session_lifetime",
        sql`${table.expiresAt} > ${table.createdAt} AND ${table.expiresAt} <= ${table.createdAt} + interval '1 hour'`,
      ),
      check(
        "session_revocation",
        sql`${table.revokedAt} IS NULL OR ${table.revokedAt} >= ${table.createdAt}`,
      ),
      index("sessions_expires_idx").on(table.expiresAt),
    ],
  )
  .enableRLS();

/** Bounded, shared login throttle row; created by migration, never per-email or per-IP. */
export const loginLimit = privateSchema
  .table(
    "login_limit",
    {
      id: smallint("id").primaryKey(),
      windowStartedAt: timestamp("window_started_at", {
        withTimezone: true,
      }).notNull(),
      attempts: smallint("attempts").notNull(),
    },
    (table) => [
      check("login_limit_singleton", sql`${table.id} = 1`),
      check(
        "login_limit_attempts",
        sql`${table.attempts} >= 0 AND ${table.attempts} <= 11`,
      ),
    ],
  )
  .enableRLS();
