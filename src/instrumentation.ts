/** Next Node startup boundary. Invalid configuration fails before serving requests; edge runtime is unused. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { parseServerEnv } = await import("./server/core/env");
    parseServerEnv(process.env);
  }
}
