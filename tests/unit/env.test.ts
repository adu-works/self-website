/** Configuration boundary tests: invalid secrets must never appear in error text. */
import { describe, expect, it } from "vitest";
import { parseServerEnv } from "../../src/server/core/env";
const valid = {
  APP_ENV: "local",
  APP_ORIGIN: "http://localhost:3000",
  DATABASE_URL: "postgresql://self_runtime:secret@127.0.0.1:55439/self_dev",
};
describe("server configuration", () => {
  it("accepts a local runtime connection", () => {
    expect(parseServerEnv(valid).appEnv).toBe("local");
  });
  it("rejects missing configuration without exposing secrets", () => {
    expect(() =>
      parseServerEnv({ ...valid, DATABASE_URL: "secret-not-a-url" }),
    ).toThrow("DATABASE_URL");
    expect(() =>
      parseServerEnv({ ...valid, DATABASE_URL: "secret-not-a-url" }),
    ).not.toThrow("secret-not-a-url");
    expect(() => parseServerEnv({})).toThrow("APP_ENV");
  });
  it("requires HTTPS and verified database TLS outside local development", () => {
    expect(() => parseServerEnv({ ...valid, APP_ENV: "production" })).toThrow();
    expect(() =>
      parseServerEnv({
        ...valid,
        APP_ENV: "preview",
        APP_ORIGIN: "https://preview.example.com",
      }),
    ).toThrow("DATABASE_URL");
    expect(
      parseServerEnv({
        ...valid,
        APP_ENV: "production",
        APP_ORIGIN: "https://example.com",
        DATABASE_URL:
          "postgresql://self_runtime:secret@db.example.com/self?sslmode=verify-full",
      }).appEnv,
    ).toBe("production");
  });
  it("rejects privileged runtime roles and origins with credentials or paths", () => {
    for (const name of ["postgres", "self_migrator"])
      expect(() =>
        parseServerEnv({
          ...valid,
          DATABASE_URL: valid.DATABASE_URL.replace("self_runtime", name),
        }),
      ).toThrow();
    for (const origin of [
      "http://user:secret@localhost:3000",
      "http://localhost:3000/path",
      "http://localhost:3000/?secret=yes",
    ])
      expect(() => parseServerEnv({ ...valid, APP_ORIGIN: origin })).toThrow();
  });
});

it("reports malformed origins by field name, never raw URL parser details", () => {
  expect(() =>
    parseServerEnv({ ...valid, APP_ORIGIN: "secret-invalid-origin" }),
  ).toThrow("APP_ORIGIN");
});
