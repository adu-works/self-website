/** HTTP boundary tests use an injected service; no production fake-auth path is installed. */
import { describe, expect, it, vi } from "vitest";
import { createAuthHandlers } from "../../src/server/auth/http";
const origin = "https://example.com";
const token = "a".repeat(64),
  csrf = "b".repeat(64);
function fixture() {
  const session = {
    create: vi.fn(async () => ({
      token,
      csrfToken: csrf,
      expiresAt: new Date(Date.now() + 3600000),
    })),
    authenticate: vi.fn(async () => ({ subject: "owner" })),
    logout: vi.fn(async () => {}),
  };
  const consumeAttempt = vi.fn(async () => true);
  return {
    session,
    consumeAttempt,
    handlers: createAuthHandlers({
      origin,
      secure: true,
      session,
      consumeAttempt,
    }),
  };
}
function login(
  headers: Record<string, string> = {},
  body = JSON.stringify({
    email: "owner@example.com",
    password: "not-a-real-password",
  }),
) {
  return new Request(origin + "/api/auth/login", {
    method: "POST",
    headers: {
      origin,
      "content-type": "application/json",
      "x-auth-request": "1",
      ...headers,
    },
    body,
  });
}
describe("auth HTTP", () => {
  it("sets separate secure host cookies, never returns token in JSON, and forbids caching", async () => {
    const { handlers } = fixture();
    const response = await handlers.login(login());
    expect(response.status).toBe(200);
    const cookies = response.headers.getSetCookie();
    expect(cookies).toHaveLength(2);
    expect(cookies[0]).toContain("__Host-self_session=");
    expect(cookies[0]).toContain("HttpOnly");
    expect(cookies[1]).not.toContain("HttpOnly");
    for (const value of cookies) {
      expect(value).toContain("Secure");
      expect(value).toContain("SameSite=Strict");
      expect(value).not.toContain("Domain=");
    }
    expect(await response.text()).not.toContain(token);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
  it("blocks foreign/missing origin, simple form posts and absent custom header before any dependency", async () => {
    const f = fixture();
    const invalidHeaders: Record<string, string>[] = [
      { origin: "https://evil.test" },
      { origin: "null" },
      { "content-type": "text/plain" },
      { "x-auth-request": "" },
    ];
    for (const headers of invalidHeaders)
      expect((await f.handlers.login(login(headers))).status).toBe(403);
    expect(f.session.create).not.toHaveBeenCalled();
    expect(f.consumeAttempt).not.toHaveBeenCalled();
  });
  it("bounds body and rejects unknown fields, malformed JSON and invalid credentials", async () => {
    const f = fixture();
    expect((await f.handlers.login(login({}, "x".repeat(4097)))).status).toBe(
      413,
    );
    for (const body of [
      "{",
      "{}",
      JSON.stringify({
        email: "owner@example.com",
        password: "pw",
        admin: true,
      }),
    ])
      expect((await f.handlers.login(login({}, body))).status).toBe(400);
    expect(f.session.create).not.toHaveBeenCalled();
  });
  it("fails closed on rate/database failure without invoking identity service", async () => {
    const f = fixture();
    f.consumeAttempt
      .mockResolvedValueOnce(false)
      .mockRejectedValueOnce(new Error("secret database URL"));
    const limited = await f.handlers.login(login());
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBe("600");
    const failed = await f.handlers.login(login());
    expect(failed.status).toBe(503);
    expect(await failed.text()).not.toContain("secret");
    expect(f.session.create).not.toHaveBeenCalled();
  });
  it("rejects duplicate session cookies and clears cookies only after successful logout", async () => {
    const f = fixture();
    const request = new Request(origin + "/api/auth/session", {
      headers: {
        cookie: `__Host-self_session=${token}; __Host-self_session=${csrf}`,
      },
    });
    expect((await f.handlers.current(request)).status).toBe(401);
    expect(f.session.authenticate).not.toHaveBeenCalled();
    const logout = new Request(origin + "/api/auth/logout", {
      method: "POST",
      headers: {
        origin,
        "content-type": "application/json",
        "x-auth-request": "1",
        "x-csrf-token": csrf,
        cookie: `__Host-self_session=${token}`,
      },
    });
    const response = await f.handlers.logout(logout);
    expect(response.status).toBe(200);
    expect(
      response.headers.getSetCookie().every((v) => v.includes("Max-Age=0")),
    ).toBe(true);
    expect(f.session.logout).toHaveBeenCalledWith({
      token,
      csrfToken: csrf,
      origin,
      method: "POST",
    });
    f.session.logout.mockRejectedValueOnce(new Error("private-db-error"));
    const failed = await f.handlers.logout(logout);
    expect(failed.status).toBe(503);
    expect(failed.headers.getSetCookie()).toHaveLength(0);
  });
});
