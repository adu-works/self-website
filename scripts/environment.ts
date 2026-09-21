/** CLI-only environment loading. Next loads .env.local itself; scripts do so explicitly. */
import { existsSync } from "node:fs";
import { parseServerEnv, validDatabaseUrl } from "../src/server/core/env";
export function cliEnvironment() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  return parseServerEnv(process.env);
}
export function migrationUrl() {
  const env = cliEnvironment();
  const value = process.env.MIGRATION_DATABASE_URL;
  if (
    !value ||
    !validDatabaseUrl(value, "self_migrator", env.appEnv === "local")
  )
    throw new Error("Invalid MIGRATION_DATABASE_URL");
  return value;
}
