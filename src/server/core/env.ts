/** Validates server configuration for Next startup and CLI callers; never returns secrets to a client.
 * Pure parsing has no I/O. Failures report field names only, not Zod values or connection strings.
 * Record/union/narrowing: learn/typescript.md sections 8–9; implementation: learn/F00a.md.
 */
import { z } from "zod";
const loopback = new Set(["localhost", "127.0.0.1", "[::1]"]);
/** Enforces role separation and TLS. No connection occurs; malformed values return false. */
export function validDatabaseUrl(
  value: string,
  role: "self_runtime" | "self_migrator",
  local: boolean,
): boolean {
  try {
    const url = new URL(value);
    return (
      ["postgres:", "postgresql:"].includes(url.protocol) &&
      url.username === role &&
      !!url.password &&
      url.pathname.length > 1 &&
      !url.hash &&
      (local
        ? loopback.has(url.hostname) && !url.search
        : url.search === "?sslmode=verify-full")
    );
  } catch {
    return false;
  }
}
const schema = z
  .object({
    APP_ENV: z.enum(["local", "preview", "production"]),
    APP_ORIGIN: z
      .string()
      .url()
      .refine((value) => {
        // Refinements can run even when URL-format validation already failed.
        try {
          const u = new URL(value);
          return (
            ["http:", "https:"].includes(u.protocol) &&
            !u.username &&
            !u.password &&
            u.pathname === "/" &&
            !u.search &&
            !u.hash
          );
        } catch {
          return false;
        }
      }),
    DATABASE_URL: z.string(),
  })
  .superRefine((env, ctx) => {
    if (
      !validDatabaseUrl(
        env.DATABASE_URL,
        "self_runtime",
        env.APP_ENV === "local",
      )
    )
      ctx.addIssue({
        code: "custom",
        path: ["DATABASE_URL"],
        message: "Invalid database configuration",
      });
    if (env.APP_ENV !== "local" && !env.APP_ORIGIN.startsWith("https://"))
      ctx.addIssue({
        code: "custom",
        path: ["APP_ORIGIN"],
        message: "HTTPS required",
      });
  });
/** Accepts untrusted environment strings; throws a sanitized Error on missing/invalid fields. */
export function parseServerEnv(input: Record<string, string | undefined>) {
  const result = schema.safeParse(input);
  if (!result.success)
    throw new Error(
      `Invalid server configuration: ${[...new Set(result.error.issues.map((i) => i.path.join(".")))].join(", ")}`,
    );
  return {
    appEnv: result.data.APP_ENV,
    appOrigin: result.data.APP_ORIGIN,
    databaseUrl: result.data.DATABASE_URL,
  };
}
