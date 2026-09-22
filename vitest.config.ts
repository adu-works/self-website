import { defineConfig } from "vitest/config";
export default defineConfig({
  resolve: {
    alias: {
      "server-only": new URL("./tests/helpers/server-only.ts", import.meta.url)
        .pathname,
    },
  },
  test: { environment: "node", testTimeout: 15000, fileParallelism: false },
});
