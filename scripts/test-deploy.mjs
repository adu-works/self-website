/** Local deployment rehearsal with fake configuration and a previously built .next.
 * Creates an isolated ignored directory: never copies local dotenv files or contacts a database.
 * The fixed rehearsal port must be free; only the child we started receives shutdown signals.
 */
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdtemp, symlink, writeFile, rm, mkdir } from "node:fs/promises";
import { resolve, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
const root = process.cwd();
const args = ["--import", "tsx", resolve("scripts/deploy.ts")];
const env = {
  ...process.env,
  APP_ENV: "preview",
  APP_ORIGIN: "https://preview.example.com",
  DATABASE_URL:
    "postgresql://self_runtime:fake@db.example.com/self_preview?sslmode=verify-full",
  PORT: "3187",
};
delete env.MIGRATION_DATABASE_URL;
function rejected(cwd, changes, expected) {
  const result = spawnSync(process.execPath, args, {
    cwd,
    env: { ...env, ...changes },
    encoding: "utf8",
    timeout: 15000,
  });
  assert.ok(!result.error, "Process must reject by itself, without timeout");
  assert.notEqual(result.status, 0);
  const output = result.stdout + result.stderr;
  assert.ok(output.includes(expected));
  assert.ok(!output.includes("fake-private-marker"));
}
rejected(root, { APP_ENV: "local" }, "Deployment rejected");
rejected(root, { PORT: "99999" }, "Deployment rejected");
rejected(
  root,
  { MIGRATION_DATABASE_URL: "fake-private-marker" },
  "Deployment rejected",
);
await mkdir(resolve(".local"), { recursive: true });
const directory = await mkdtemp(resolve(".local/deploy-test-"));
try {
  for (const name of [
    ".next",
    "node_modules",
    "src",
    "next.config.ts",
    "package.json",
    "tsconfig.json",
  ]) {
    await symlink(join(root, name), join(directory, name));
  }
  const child = spawn(process.execPath, args, {
    cwd: directory,
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", (chunk) => {
    output += chunk.toString();
  });
  child.stderr.on("data", (chunk) => {
    output += chunk.toString();
  });
  const exited = new Promise((done, reject) => {
    child.once("error", reject);
    child.once("exit", (code) => done(code));
  });
  // Attach an error observer immediately so spawn errors cannot become unhandled rejections.
  exited.catch(() => {});
  try {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      assert.equal(child.exitCode, null, "Deployment exited before readiness");
      if (output.includes("Ready in")) break;
      await delay(100);
    }
    assert.ok(output.includes("Ready in"), "Deployment did not become ready");
    const response = await fetch("http://127.0.0.1:3187/api/health", {
      signal: AbortSignal.timeout(3000),
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: "ok" });
    child.kill("SIGTERM");
    const status = await Promise.race([
      exited,
      delay(5000).then(() => "timeout"),
    ]);
    assert.notEqual(status, "timeout", "Shutdown must propagate to Next");
  } finally {
    if (child.exitCode === null && child.signalCode === null)
      child.kill("SIGTERM");
  }
  await writeFile(
    join(directory, ".env.production.local"),
    "MIGRATION_DATABASE_URL=fake-private-marker\n",
  );
  rejected(directory, {}, "MIGRATION_DATABASE_URL");
  console.log(
    "Deployment rehearsal passed: invalid inputs, HTTP readiness, shutdown and dotenv recheck. No cloud or DB connectivity tested.",
  );
} finally {
  await rm(directory, { recursive: true, force: true });
}
