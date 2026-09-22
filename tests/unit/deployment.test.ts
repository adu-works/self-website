/** Deployment input boundaries: reject local settings, privileged secrets and ambiguous ports. */
import { describe, expect, it } from "vitest";
import { parseDeploymentEnv } from "../../src/server/core/deployment";
const valid = {
  APP_ENV: "preview",
  APP_ORIGIN: "https://preview.example.com",
  DATABASE_URL:
    "postgresql://self_runtime:fake@db.example.com/self_preview?sslmode=verify-full",
};
describe("deployment configuration", () => {
  it("accepts preview and production with a bounded default port", () => {
    expect(parseDeploymentEnv(valid).port).toBe(8080);
    expect(
      parseDeploymentEnv({ ...valid, APP_ENV: "production", PORT: "3000" })
        .port,
    ).toBe(3000);
  });
  it("rejects local deployments and loopback databases", () => {
    expect(() => parseDeploymentEnv({ ...valid, APP_ENV: "local" })).toThrow();
    for (const host of [
      "localhost",
      "127.0.0.1",
      "127.0.0.2",
      "[::1]",
      "[::ffff:7f00:1]",
      "0.0.0.0",
    ]) {
      expect(() =>
        parseDeploymentEnv({
          ...valid,
          DATABASE_URL: `postgresql://self_runtime:fake@${host}/self?sslmode=verify-full`,
        }),
      ).toThrow("DATABASE_URL");
    }
  });
  it("rejects migration credentials without printing them", () => {
    const input = {
      ...valid,
      MIGRATION_DATABASE_URL: "private-migration-secret",
    };
    expect(() => parseDeploymentEnv(input)).toThrow("MIGRATION_DATABASE_URL");
    expect(() => parseDeploymentEnv(input)).not.toThrow(
      "private-migration-secret",
    );
  });
  it("accepts port endpoints and rejects non-decimal or out-of-range values", () => {
    for (const port of ["1", "65535"])
      expect(parseDeploymentEnv({ ...valid, PORT: port }).port).toBe(
        Number(port),
      );
    for (const port of [
      "",
      "0",
      "65536",
      "-1",
      "1.5",
      "1e3",
      " 3000",
      "3000junk",
      "03000",
    ]) {
      expect(() => parseDeploymentEnv({ ...valid, PORT: port })).toThrow(
        "PORT",
      );
    }
  });
  it("retains HTTPS, runtime-role and verified TLS requirements", () => {
    expect(() =>
      parseDeploymentEnv({ ...valid, APP_ORIGIN: "http://example.com" }),
    ).toThrow("APP_ORIGIN");
    for (const url of [
      valid.DATABASE_URL.replace("self_runtime", "self_migrator"),
      valid.DATABASE_URL.replace("verify-full", "require"),
    ]) {
      expect(() => parseDeploymentEnv({ ...valid, DATABASE_URL: url })).toThrow(
        "DATABASE_URL",
      );
    }
  });
});
