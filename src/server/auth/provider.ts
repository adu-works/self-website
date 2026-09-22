/** Supabase Auth password grant + server-side /user verification. No browser provider session.
 * Config comes from authConfig, never from a request. No redirects, retries, persistence or logs.
 * Refresh tokens are discarded. Supabase Auth OpenAPI and trust boundary: learn/F01b.md.
 */
import "server-only";
import { z } from "zod";
import { readJson } from "./body";
import { AuthUnavailable } from "./errors";
export const credentialsSchema = z
  .object({ email: z.email().max(254), password: z.string().min(1).max(1024) })
  .strict();
export function createIdentityVerifier(
  config: { url: string; key: string },
  request: typeof fetch = fetch,
) {
  return async (proof: unknown) => {
    const credentials = credentialsSchema.safeParse(proof);
    if (!credentials.success) throw new Error("UNAUTHENTICATED");
    async function call(path: string, init: RequestInit) {
      try {
        const response = await request(config.url + "/auth/v1" + path, {
          ...init,
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(5000),
          headers: {
            apikey: config.key,
            "content-type": "application/json",
            ...init.headers,
          },
        });
        if (
          response.status === 400 ||
          response.status === 401 ||
          response.status === 403
        ) {
          void response.body?.cancel().catch(() => {});
          throw new Error("UNAUTHENTICATED");
        }
        if (!response.ok) {
          void response.body?.cancel().catch(() => {});
          throw new AuthUnavailable();
        }
        return await readJson(response.body, 65536);
      } catch (error) {
        if (error instanceof Error && error.message === "UNAUTHENTICATED")
          throw error;
        throw new AuthUnavailable();
      }
    }
    const result = z
      .object({ access_token: z.string().min(1).max(16384) })
      .safeParse(
        await call("/token?grant_type=password", {
          method: "POST",
          body: JSON.stringify(credentials.data),
        }),
      );
    if (!result.success) throw new AuthUnavailable();
    const user = z
      .object({
        id: z.uuid(),
        factors: z.array(z.object({ status: z.string() })).optional(),
      })
      .safeParse(
        await call("/user", {
          method: "GET",
          headers: { Authorization: `Bearer ${result.data.access_token}` },
        }),
      );
    if (!user.success) throw new AuthUnavailable();
    // Do not bypass an enrolled MFA factor: its challenge UI is not implemented yet.
    if (user.data.factors?.some((factor) => factor.status === "verified"))
      throw new Error("UNAUTHENTICATED");
    return { subject: user.data.id };
  };
}
