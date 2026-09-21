/** SQL generation is offline; applying reviewed SQL is a separate command with migration credentials. */
import { defineConfig } from "drizzle-kit";
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/core/schema.ts",
  out: "./drizzle",
});
