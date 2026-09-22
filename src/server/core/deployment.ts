/** Deployment-only configuration for the launch CLI and Next after dotenv loading.
 * Extends the shared runtime rules; does not connect to a database or prove DNS/TLS reachability.
 * Callers receive only the listener port. Syntax: learn/typescript.md, deployment supplement.
 */
import { parseServerEnv } from "./env";
/** Validate injected cloud settings; throw field names only, never credentials.
 * Reject privileged migration settings in the web process, even if loaded by Next from a file.
 */
export function parseDeploymentEnv(input: Record<string, string | undefined>) {
  const env = parseServerEnv(input);
  if (env.appEnv === "local") throw new Error("Invalid deployment APP_ENV");
  if (input.MIGRATION_DATABASE_URL)
    throw new Error("Remove MIGRATION_DATABASE_URL from web deployment");
  const host = new URL(env.databaseUrl).hostname.toLowerCase();
  // This is a configuration mistake check, not SSRF protection or DNS resolution.
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "[::]" ||
    host === "[::1]" ||
    host.startsWith("127.") ||
    host.startsWith("[::ffff:")
  )
    throw new Error("Invalid deployment DATABASE_URL host");
  const rawPort = input.PORT ?? "8080";
  if (!/^[1-9][0-9]{0,4}$/.test(rawPort))
    throw new Error("Invalid deployment PORT");
  const port = Number(rawPort);
  if (port > 65535) throw new Error("Invalid deployment PORT");
  return { port };
}
