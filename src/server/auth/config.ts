/** Server-only provider configuration. Disabled until explicitly enabled and fully configured.
 * Only hosted Supabase HTTPS origins and publishable keys are accepted; no admin/service key.
 */
import "server-only";
import { z } from "zod";
const schema = z.object({
  AUTH_OWNER_SUBJECT: z.uuid(),
  SUPABASE_URL: z.string().regex(/^https:\/\/[a-z0-9-]+\.supabase\.co$/),
  SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .regex(/^sb_publishable_[A-Za-z0-9_-]{16,256}$/),
});
export function authConfig(input: Record<string, string | undefined>) {
  if (input.AUTH_ENABLED !== "true") return null;
  const result = schema.safeParse(input);
  if (!result.success) return null;
  return {
    subject: result.data.AUTH_OWNER_SUBJECT,
    url: result.data.SUPABASE_URL,
    key: result.data.SUPABASE_PUBLISHABLE_KEY,
  };
}
