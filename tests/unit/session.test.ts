/** Session rules exercise attacker-controlled tokens/headers and a test-only identity verifier. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createSessionService,
  hashToken,
  type SessionRecord,
  type SessionStore,
} from "../../src/server/auth/session";
const owner = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
let now: Date;
let rows: Map<string, SessionRecord>;
let store: SessionStore;
const verify = vi.fn<(proof: unknown) => Promise<unknown>>();
function service() {
  return createSessionService({
    store,
    verifyIdentity: verify,
    ownerSubject: owner,
    origin: "https://example.com",
    now: () => now,
  });
}
beforeEach(() => {
  now = new Date("2026-09-22T00:00:00Z");
  rows = new Map();
  store = {
    insert: vi.fn(async (row) => {
      rows.set(row.tokenHash, row);
    }),
    find: vi.fn(async (hash) => rows.get(hash) ?? null),
    revoke: vi.fn(async (hash, at) => {
      const row = rows.get(hash);
      if (row && !row.revokedAt) row.revokedAt = at;
    }),
  };
  verify.mockReset().mockResolvedValue({ subject: owner });
});
describe("private session service", () => {
  it("issues independent random tokens and persists only digests", async () => {
    const s = service();
    const a = await s.create("verified-by-test-adapter");
    const b = await s.create("second-proof");
    expect(a.token).toMatch(/^[a-f0-9]{64}$/);
    expect(a.csrfToken).not.toBe(a.token);
    expect(b.token).not.toBe(a.token);
    const row = rows.get(hashToken(a.token));
    expect(row?.csrfHash).toBe(hashToken(a.csrfToken));
    expect(JSON.stringify(row)).not.toContain(a.token);
    expect(JSON.stringify(row)).not.toContain(a.csrfToken);
    expect(a.expiresAt.getTime() - now.getTime()).toBe(3600000);
    expect(await s.authenticate(a.token)).toEqual({ subject: owner });
  });
  it("requires verified owner identity before writing", async () => {
    verify
      .mockResolvedValueOnce({ subject: other })
      .mockResolvedValueOnce({ subject: "bad" })
      .mockRejectedValueOnce(new Error("private-provider-secret"));
    for (let i = 0; i < 3; i += 1)
      await expect(service().create("proof")).rejects.toThrow(
        "UNAUTHENTICATED",
      );
    expect(store.insert).not.toHaveBeenCalled();
  });
  it("rejects missing, oversized and malformed tokens before DB access", async () => {
    for (const token of [
      undefined,
      null,
      1,
      "",
      "a".repeat(65),
      "G".repeat(64),
      {},
    ]) {
      await expect(service().authenticate(token)).rejects.toThrow(
        "UNAUTHENTICATED",
      );
    }
    expect(store.find).not.toHaveBeenCalled();
  });
  it("rejects unknown, expired (including exact boundary) and future sessions", async () => {
    const s = service();
    await expect(s.authenticate("a".repeat(64))).rejects.toThrow(
      "UNAUTHENTICATED",
    );
    const a = await s.create("proof");
    now = new Date(a.expiresAt.getTime() - 1);
    expect(await s.authenticate(a.token)).toEqual({ subject: owner });
    now = a.expiresAt;
    await expect(s.authenticate(a.token)).rejects.toThrow("UNAUTHENTICATED");
    now = new Date("2026-09-21T23:59:59Z");
    await expect(s.authenticate(a.token)).rejects.toThrow("UNAUTHENTICATED");
  });
  it("binds CSRF to session and exact configured origin, allowing only write methods", async () => {
    const s = service();
    const a = await s.create("proof");
    const b = await s.create("proof");
    const request = {
      token: a.token,
      csrfToken: a.csrfToken,
      origin: "https://example.com",
      method: "POST",
    };
    expect(await s.authorizeWrite(request)).toEqual({ subject: owner });
    for (const method of ["PUT", "PATCH", "DELETE"])
      expect(await s.authorizeWrite({ ...request, method })).toEqual({
        subject: owner,
      });
    for (const origin of [
      null,
      "null",
      "https://example.com.evil.test",
      "https://example.com/",
      "http://example.com",
      "https://example.com:444",
    ]) {
      await expect(s.authorizeWrite({ ...request, origin })).rejects.toThrow(
        "FORBIDDEN",
      );
    }
    for (const csrfToken of [
      undefined,
      a.token,
      b.csrfToken,
      "x".repeat(10000),
    ])
      await expect(s.authorizeWrite({ ...request, csrfToken })).rejects.toThrow(
        "FORBIDDEN",
      );
    for (const method of ["GET", "HEAD", "OPTIONS", "post", null, {}])
      await expect(s.authorizeWrite({ ...request, method })).rejects.toThrow(
        "FORBIDDEN",
      );
  });
  it("protects logout, revokes persistently and does not revoke a second session", async () => {
    const s = service();
    const a = await s.create("proof");
    const b = await s.create("proof");
    const request = {
      token: a.token,
      csrfToken: a.csrfToken,
      origin: "https://example.com",
      method: "POST",
    };
    await expect(
      s.logout({ ...request, csrfToken: b.csrfToken }),
    ).rejects.toThrow("FORBIDDEN");
    expect(store.revoke).not.toHaveBeenCalled();
    await s.logout(request);
    await expect(s.authenticate(a.token)).rejects.toThrow("UNAUTHENTICATED");
    expect(await s.authenticate(b.token)).toEqual({ subject: owner });
  });
  it("fails closed on DB failure and rejects malformed stored data or changed owner", async () => {
    const s = service();
    const a = await s.create("proof");
    const row = rows.get(hashToken(a.token));
    if (!row) throw new Error("Missing test fixture");
    row.subject = other;
    await expect(s.authenticate(a.token)).rejects.toThrow("UNAUTHENTICATED");
    vi.mocked(store.find).mockResolvedValueOnce({ bad: true });
    await expect(s.authenticate(a.token)).rejects.toThrow("UNAUTHENTICATED");
    vi.mocked(store.find).mockRejectedValueOnce(
      new Error("database unavailable"),
    );
    await expect(s.authenticate(a.token)).rejects.toThrow(
      "database unavailable",
    );
  });
  it("does not return a usable session if persistence fails", async () => {
    vi.mocked(store.insert).mockRejectedValueOnce(
      new Error("database unavailable"),
    );
    await expect(service().create("proof")).rejects.toThrow(
      "database unavailable",
    );
  });
  it("rejects invalid server-owned configuration and invalid clocks", async () => {
    for (const origin of [
      "https://example.com/path",
      "http://remote.example.com",
      "https://user:secret@example.com",
    ]) {
      expect(() =>
        createSessionService({
          store,
          verifyIdentity: verify,
          ownerSubject: owner,
          origin,
        }),
      ).toThrow("Invalid session configuration");
    }
    expect(() =>
      createSessionService({
        store,
        verifyIdentity: verify,
        ownerSubject: "",
        origin: "https://example.com",
      }),
    ).toThrow("Invalid session configuration");
    now = new Date("invalid");
    await expect(service().create("proof")).rejects.toThrow(
      "Invalid session clock",
    );
    expect(store.insert).not.toHaveBeenCalled();
  });
});
