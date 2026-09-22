/** Shared fixed-window limit for the single-owner login endpoint. No spoofable forwarded IP keys.
 * One pre-created row bounds storage; PostgreSQL serializes concurrent updates across processes.
 * A global limit can also delay the owner during abuse; edge protection is still required at launch.
 */
import "server-only";
import type { Pool } from "pg";
export async function consumeLoginAttempt(pool: Pool): Promise<boolean> {
  const result = await pool.query(`UPDATE app_private.login_limit SET
    attempts = CASE WHEN clock_timestamp() >= window_started_at + interval '10 minutes' THEN 1 ELSE LEAST(attempts + 1, 11) END,
    window_started_at = CASE WHEN clock_timestamp() >= window_started_at + interval '10 minutes' THEN clock_timestamp() ELSE window_started_at END
    WHERE id=1 RETURNING attempts`);
  if (result.rowCount !== 1 || typeof result.rows[0].attempts !== "number")
    throw new Error("Login limiter unavailable");
  return result.rows[0].attempts <= 10;
}
