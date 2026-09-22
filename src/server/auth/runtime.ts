/** Lazy, server-only auth wiring. Missing config returns 503 without DB/provider calls.
 * No request-controlled verifier or fake identity path. Pool is reused per Node process.
 */
import "server-only";
import { authConfig } from "./config";
import { createIdentityVerifier } from "./provider";
import { createSessionService } from "./session";
import { createSessionStore } from "./session-store";
import { createDatabase } from "../core/database";
import { parseServerEnv } from "../core/env";
import { createAuthHandlers, authResponse } from "./http";
import { consumeLoginAttempt } from "./login-limit";
let handlers: ReturnType<typeof createAuthHandlers> | undefined;
export async function authRoute(
  action: "login" | "current" | "logout",
  request: Request,
) {
  try {
    const config = authConfig(process.env);
    if (!config) return authResponse({ error: "AUTH_NOT_CONFIGURED" }, 503);
    if (!handlers) {
      const env = parseServerEnv(process.env);
      const origin = new URL(env.appOrigin).origin;
      // Service constructor rejects non-loopback HTTP even in local mode.
      const database = createDatabase(env.databaseUrl);
      const session = createSessionService({
        store: createSessionStore(database.pool),
        verifyIdentity: createIdentityVerifier(config),
        ownerSubject: config.subject,
        origin,
      });
      handlers = createAuthHandlers({
        origin,
        secure: origin.startsWith("https:"),
        session,
        consumeAttempt: () => consumeLoginAttempt(database.pool),
      });
    }
    return await handlers[action](request);
  } catch {
    return authResponse({ error: "AUTH_UNAVAILABLE" }, 503);
  }
}
