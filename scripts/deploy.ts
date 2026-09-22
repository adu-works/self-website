/** Launch a prebuilt Node deployment; platform injects configuration, no local dotenv loading here.
 * Next rechecks after its own dotenv loading via DEPLOYMENT_MODE in next.config.ts.
 * No migrations run here. The platform must provide HTTPS and supervise this foreground process.
 */
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { parseDeploymentEnv } from "../src/server/core/deployment";
/** Start Next with fixed arguments (no shell interpolation); relay shutdown to the child.
 * A spawn failure or signal termination is not reported as successful startup.
 */
function main() {
  const { port } = parseDeploymentEnv(process.env);
  const child = spawn(
    process.execPath,
    [
      resolve("node_modules/next/dist/bin/next"),
      "start",
      "--hostname",
      "0.0.0.0",
      "--port",
      String(port),
    ],
    {
      stdio: "inherit",
      env: { ...process.env, NODE_ENV: "production", DEPLOYMENT_MODE: "node" },
    },
  );
  const terminate = () => child.kill("SIGTERM");
  const interrupt = () => child.kill("SIGINT");
  process.on("SIGTERM", terminate);
  process.on("SIGINT", interrupt);
  child.on("error", () => {
    console.error("Deployment process could not start");
    process.exitCode = 1;
  });
  child.on("exit", (code) => {
    process.off("SIGTERM", terminate);
    process.off("SIGINT", interrupt);
    process.exitCode = code ?? 1;
  });
}
try {
  main();
} catch {
  // Do not print raw exceptions: configuration may contain secrets.
  console.error(
    "Deployment rejected: check APP_ENV, APP_ORIGIN, DATABASE_URL, PORT and absence of MIGRATION_DATABASE_URL",
  );
  process.exitCode = 1;
}
