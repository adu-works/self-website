/** Local production smoke check. Requires pnpm build and a running pnpm start on port 3000.
 * A separate child on 3109 verifies invalid configuration exits without printing a secret.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
const page = await fetch("http://127.0.0.1:3000");
assert.equal(page.status, 200);
const html = await page.text();
assert.ok(html.includes("工程启动页"));
assert.ok(html.includes("noindex"));
assert.ok(!html.includes("postgresql://"));
const health = await fetch("http://127.0.0.1:3000/api/health");
assert.equal(health.status, 200);
assert.equal(health.headers.get("cache-control"), "no-store");
assert.deepEqual(await health.json(), { status: "ok" });
const absent = await fetch("http://127.0.0.1:3000/api/admin/content");
assert.equal(absent.status, 404);
const result = spawnSync(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "--hostname",
    "127.0.0.1",
    "--port",
    "3109",
  ],
  {
    env: {
      ...process.env,
      APP_ENV: "production",
      APP_ORIGIN: "http://invalid.local",
      DATABASE_URL: "not-a-url-secret",
    },
    encoding: "utf8",
    timeout: 10000,
  },
);
const output = result.stdout + result.stderr;
assert.ok(
  !result.error,
  "Invalid configuration must exit itself, not wait for test timeout",
);
assert.notEqual(result.status, 0);
assert.ok(output.includes("Invalid server configuration"));
assert.ok(!output.includes("not-a-url-secret"));
console.log(
  "Smoke passed: page, noindex, health/no-store, absent business API, invalid startup rejected without secret leakage.",
);
