/** Server-only session rules; called by future auth routes after a trusted identity verifier.
 * No HTTP routes or provider bypass exist in F01a. Stores receive digests, never raw tokens.
 * Interfaces/unknown/null/type inference: learn/typescript.md section 17; lifecycle: learn/F01a.md.
 */
import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { AuthUnavailable } from "./errors";
const tokenSchema = z.string().regex(/^[a-f0-9]{64}$/);
const identitySchema = z.object({ subject: z.uuid() });
const recordSchema = z.object({
  tokenHash: tokenSchema,
  csrfHash: tokenSchema,
  subject: z.uuid(),
  createdAt: z.date(),
  expiresAt: z.date(),
  revokedAt: z.date().nullable(),
});
export type SessionRecord = z.infer<typeof recordSchema>;
/** SQL adapter implements this contract. Test-only memory storage lives under tests/.
 * Persistence errors propagate; callers must fail closed and not echo raw driver errors to HTTP.
 */
export interface SessionStore {
  insert(record: SessionRecord): Promise<void>;
  find(tokenHash: string): Promise<unknown>;
  revoke(tokenHash: string, now: Date): Promise<void>;
}
export type WriteRequest = {
  token: unknown;
  csrfToken: unknown;
  origin: unknown;
  method: unknown;
};
const lifetimeMs = 60 * 60 * 1000;
/** Hash a validated high-entropy token. Not a password-hashing function. No I/O. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
/** Configure server-owned dependencies once. verifyIdentity MUST validate provider credentials;
 * TS interfaces are not cryptographic proof. This slice has no production verifier implementation.
 * now is injected only for deterministic tests; normal callers use the system clock.
 */
export function createSessionService(options: {
  store: SessionStore;
  verifyIdentity: (proof: unknown) => Promise<unknown>;
  ownerSubject: string;
  origin: string;
  now?: () => Date;
}) {
  const owner = z.uuid().safeParse(options.ownerSubject);
  const origin = new URL(options.origin);
  if (
    !owner.success ||
    !["https:", "http:"].includes(origin.protocol) ||
    origin.origin !== options.origin ||
    (origin.protocol === "http:" &&
      !["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname))
  )
    throw new Error("Invalid session configuration");
  const clock = options.now ?? (() => new Date());
  function now() {
    const time = clock();
    if (!z.date().safeParse(time).success)
      throw new Error("Invalid session clock");
    return time;
  }
  /** Resolve untrusted token to a current owner session; never cache authorization results. */
  async function load(token: unknown) {
    const parsed = tokenSchema.safeParse(token);
    if (!parsed.success) throw new Error("UNAUTHENTICATED");
    const result = recordSchema.safeParse(
      await options.store.find(hashToken(parsed.data)),
    );
    const time = now().getTime();
    if (!result.success) throw new Error("UNAUTHENTICATED");
    const row = result.data;
    if (
      row.tokenHash !== hashToken(parsed.data) ||
      row.subject !== owner.data ||
      row.revokedAt !== null ||
      row.createdAt.getTime() > time ||
      row.expiresAt.getTime() <= time ||
      row.expiresAt.getTime() <= row.createdAt.getTime() ||
      row.expiresAt.getTime() - row.createdAt.getTime() > lifetimeMs
    )
      throw new Error("UNAUTHENTICATED");
    return row;
  }
  /** Check synchronizer CSRF token plus exact Origin for mutating methods only.
   * This is a preflight check, not a transaction lock for future business writes.
   */
  async function writeSession(request: WriteRequest) {
    const row = await load(request.token);
    const csrf = tokenSchema.safeParse(request.csrfToken);
    if (
      typeof request.method !== "string" ||
      !["POST", "PUT", "PATCH", "DELETE"].includes(request.method) ||
      request.origin !== options.origin ||
      !csrf.success ||
      !timingSafeEqual(
        Buffer.from(hashToken(csrf.data), "hex"),
        Buffer.from(row.csrfHash, "hex"),
      )
    )
      throw new Error("FORBIDDEN");
    return row;
  }
  return {
    /** Validate identity via the injected verifier, then issue a fresh one-hour session.
     * Tokens return only after insert succeeds. They must later use HTTPS/HttpOnly cookie +
     * same-origin CSRF delivery, never logs or localStorage (transport is F01b).
     */
    async create(proof: unknown) {
      let identity;
      try {
        identity = identitySchema.safeParse(
          await options.verifyIdentity(proof),
        );
      } catch (error) {
        if (error instanceof AuthUnavailable) throw error;
        throw new Error("UNAUTHENTICATED");
      }
      if (!identity.success || identity.data.subject !== owner.data)
        throw new Error("UNAUTHENTICATED");
      const token = randomBytes(32).toString("hex");
      const csrfToken = randomBytes(32).toString("hex");
      const createdAt = now();
      const expiresAt = new Date(createdAt.getTime() + lifetimeMs);
      await options.store.insert({
        tokenHash: hashToken(token),
        csrfHash: hashToken(csrfToken),
        subject: identity.data.subject,
        createdAt,
        expiresAt,
        revokedAt: null,
      });
      return { token, csrfToken, expiresAt };
    },
    /** Read authentication returns a minimal principal; no secrets or database record escape. */
    async authenticate(token: unknown) {
      return { subject: (await load(token)).subject };
    },
    async authorizeWrite(request: WriteRequest) {
      return { subject: (await writeSession(request)).subject };
    },
    /** POST-only logout persists revocation. Already revoked sessions remain unauthenticated;
     * a future HTTP route may normalize repeated logout to success while clearing its cookie.
     */
    async logout(request: WriteRequest) {
      if (request.method !== "POST") throw new Error("FORBIDDEN");
      const row = await writeSession(request);
      await options.store.revoke(row.tokenHash, now());
    },
  };
}
