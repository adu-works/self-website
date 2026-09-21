/** Project-owned PostgreSQL cluster. Uses installed PostgreSQL binaries; never changes a system service.
 * Credentials stay in ignored .local files. Start is repeatable; stop keeps data for review.
 * Node syntax and lifecycle notes: learn/logs/041-foundation.md.
 */
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  unlinkSync,
} from "node:fs";
import { resolve, join } from "node:path";
import { Client } from "pg";
const root = resolve(".local");
const data = join(root, "postgres");
const port = 55439;
const run = (name, args) =>
  execFileSync(name, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
async function main() {
  if (!["start", "stop"].includes(process.argv[2]))
    throw new Error("Use start or stop");
  if (process.argv[2] === "stop") {
    if (existsSync(join(data, "postmaster.pid")))
      run("pg_ctl", ["-D", data, "-m", "fast", "-w", "stop"]);
    console.log("Project database stopped; data retained.");
    return;
  }
  mkdirSync(root, { recursive: true, mode: 0o700 });
  const secretFile = join(root, "database.json");
  if (!existsSync(secretFile))
    writeFileSync(
      secretFile,
      JSON.stringify({
        admin: randomBytes(24).toString("hex"),
        runtime: randomBytes(24).toString("hex"),
        migrator: randomBytes(24).toString("hex"),
      }),
      { mode: 0o600, flag: "wx" },
    );
  const secrets = JSON.parse(readFileSync(secretFile, "utf8"));
  // Stored passwords are generated hex only, so SQL literals below cannot contain quotes.
  if (
    !Object.values(secrets).every(
      (s) => typeof s === "string" && /^[a-f0-9]{48}$/.test(s),
    )
  )
    throw new Error("Invalid local credentials file");
  if (!existsSync(join(data, "PG_VERSION"))) {
    const pw = join(root, "init-password");
    writeFileSync(pw, secrets.admin, { mode: 0o600 });
    try {
      run("initdb", [
        "-D",
        data,
        "-U",
        "self_bootstrap",
        "--auth=scram-sha-256",
        `--pwfile=${pw}`,
        "--encoding=UTF8",
        "--locale=C",
      ]);
    } finally {
      unlinkSync(pw);
    }
  }
  if (!existsSync(join(data, "postmaster.pid")))
    run("pg_ctl", [
      "-D",
      data,
      "-l",
      join(root, "postgres.log"),
      "-o",
      `-h 127.0.0.1 -p ${port} -k ${root}`,
      "-w",
      "start",
    ]);
  const admin = new Client({
    host: "127.0.0.1",
    port,
    user: "self_bootstrap",
    password: secrets.admin,
    database: "postgres",
  });
  await admin.connect();
  try {
    for (const [role, password] of [
      ["self_migrator", secrets.migrator],
      ["self_runtime", secrets.runtime],
    ]) {
      if (
        !(await admin.query("SELECT 1 FROM pg_roles WHERE rolname=$1", [role]))
          .rowCount
      )
        await admin.query(
          `CREATE ROLE ${role} LOGIN PASSWORD '${password}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS`,
        );
    }
    for (const name of ["self_dev", "self_test"]) {
      if (
        !(
          await admin.query("SELECT 1 FROM pg_database WHERE datname=$1", [
            name,
          ])
        ).rowCount
      )
        await admin.query(`CREATE DATABASE ${name} OWNER self_migrator`);
      await admin.query(`REVOKE ALL ON DATABASE ${name} FROM PUBLIC`);
      await admin.query(`GRANT CONNECT ON DATABASE ${name} TO self_runtime`);
      const connection = new Client({
        host: "127.0.0.1",
        port,
        user: "self_bootstrap",
        password: secrets.admin,
        database: name,
      });
      await connection.connect();
      try {
        await connection.query("REVOKE ALL ON SCHEMA public FROM PUBLIC");
      } finally {
        await connection.end();
      }
    }
  } finally {
    await admin.end();
  }
  for (const [file, database] of [
    [".env.local", "self_dev"],
    [".local/test.env", "self_test"],
  ]) {
    if (!existsSync(file))
      writeFileSync(
        file,
        `APP_ENV=local\nAPP_ORIGIN=http://localhost:3000\nDATABASE_URL=postgresql://self_runtime:${secrets.runtime}@127.0.0.1:${port}/${database}\nMIGRATION_DATABASE_URL=postgresql://self_migrator:${secrets.migrator}@127.0.0.1:${port}/${database}\n`,
        { mode: 0o600, flag: "wx" },
      );
  }
  console.log(
    "Project PostgreSQL ready on 127.0.0.1:55439 (self_dev / self_test). Existing environment files preserved.",
  );
}
main().catch(() => {
  console.error(
    "Local database setup failed. Check PostgreSQL binaries, port 55439, and .local/postgres.log. Credentials omitted.",
  );
  process.exitCode = 1;
});
