/** Provider responses are fixtures; tests prove adapter behavior, not real Supabase reachability. */
import { describe, expect, it, vi } from "vitest";
import { authConfig } from "../../src/server/auth/config";
import { createIdentityVerifier } from "../../src/server/auth/provider";
const subject = "11111111-1111-4111-8111-111111111111";
const config = {
  url: "https://project.supabase.co",
  key: "sb_publishable_abcdefghijklmnop",
};
const proof = { email: "owner@example.com", password: "example-password" };
describe("auth provider/config", () => {
  it("requires explicit complete configuration and rejects privileged keys or arbitrary URLs", () => {
    const env = {
      AUTH_ENABLED: "true",
      AUTH_OWNER_SUBJECT: subject,
      SUPABASE_URL: config.url,
      SUPABASE_PUBLISHABLE_KEY: config.key,
    };
    expect(authConfig(env)).toEqual({ ...config, subject });
    expect(authConfig({})).toBeNull();
    expect(authConfig({ ...env, AUTH_ENABLED: "false" })).toBeNull();
    for (const url of [
      "http://project.supabase.co",
      "https://evil.test",
      "https://project.supabase.co.evil.test",
      "https://project.supabase.co/path",
    ])
      expect(authConfig({ ...env, SUPABASE_URL: url })).toBeNull();
    expect(
      authConfig({ ...env, SUPABASE_PUBLISHABLE_KEY: "sb_secret_private" }),
    ).toBeNull();
  });
  it("verifies returned access token with provider /user and drops provider credentials", async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        Response.json({
          access_token: "upstream-access",
          refresh_token: "upstream-refresh",
          user: { id: "forged-body-id" },
        }),
      )
      .mockResolvedValueOnce(Response.json({ id: subject }));
    expect(await createIdentityVerifier(config, request)(proof)).toEqual({
      subject,
    });
    expect(request.mock.calls[0][0]).toBe(
      config.url + "/auth/v1/token?grant_type=password",
    );
    expect(request.mock.calls[1][0]).toBe(config.url + "/auth/v1/user");
    expect(request.mock.calls[1][1]?.headers).toMatchObject({
      Authorization: "Bearer upstream-access",
    });
    for (const call of request.mock.calls) {
      expect(call[1]?.redirect).toBe("error");
      expect(call[1]?.signal).toBeInstanceOf(AbortSignal);
    }
  });
  it("rejects malformed, unauthenticated, MFA and unavailable replies without leaking provider text", async () => {
    for (const response of [
      new Response("upstream-secret", { status: 401 }),
      Response.json({ access_token: 123 }),
      new Response("upstream-secret", { status: 503 }),
    ]) {
      const request = vi.fn<typeof fetch>().mockResolvedValueOnce(response);
      await expect(
        createIdentityVerifier(config, request)(proof),
      ).rejects.not.toThrow("upstream-secret");
    }
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ access_token: "token" }))
      .mockResolvedValueOnce(
        Response.json({ id: subject, factors: [{ status: "verified" }] }),
      );
    await expect(
      createIdentityVerifier(config, request)(proof),
    ).rejects.toThrow("UNAUTHENTICATED");
    const network = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new Error("private-connection-details"));
    await expect(
      createIdentityVerifier(config, network)(proof),
    ).rejects.toThrow("AUTH_UNAVAILABLE");
  });
});
