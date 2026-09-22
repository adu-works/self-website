/** PostgreSQL adapter for internal sessions. Pool lifetime belongs to its caller.
 * Fixed SQL + bound values prevent token/identity data from becoming SQL instructions.
 * Runtime grants and RLS are in the reviewed session_access migration; see learn/F01a.md.
 */
import "server-only";
import type { Pool } from "pg";
import type { SessionStore } from "./session";
/** Each operation is one atomic SQL statement. This is not a multi-statement business transaction.
 * Driver errors propagate internally; a future HTTP boundary must sanitize them.
 */
export function createSessionStore(pool: Pool): SessionStore {
  return {
    async insert(row) {
      // revoked_at is deliberately omitted: runtime may only insert an active session.
      await pool.query(
        `INSERT INTO app_private.sessions(token_hash, csrf_hash, subject, created_at, expires_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          row.tokenHash,
          row.csrfHash,
          row.subject,
          row.createdAt,
          row.expiresAt,
        ],
      );
    },
    async find(hash) {
      const result = await pool.query(
        `SELECT token_hash AS "tokenHash", csrf_hash AS "csrfHash", subject,
                created_at AS "createdAt", expires_at AS "expiresAt", revoked_at AS "revokedAt"
         FROM app_private.sessions WHERE token_hash=$1`,
        [hash],
      );
      // The service validates the returned shape with Zod instead of trusting a query generic.
      return result.rows[0] ?? null;
    },
    async revoke(hash, now) {
      // Conditional update makes concurrent revocation idempotent and never restores a session.
      await pool.query(
        "UPDATE app_private.sessions SET revoked_at=$2 WHERE token_hash=$1 AND revoked_at IS NULL",
        [hash, now],
      );
    },
  };
}
