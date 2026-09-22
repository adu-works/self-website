/** Credential streams are bounded by bytes and time even when Content-Length is absent. */
import { afterEach, expect, it, vi } from "vitest";
import { readJson } from "../../src/server/auth/body";
afterEach(() => vi.useRealTimers());
it("caps UTF-8 bytes, not characters", async () => {
  await expect(
    readJson(
      new Response(JSON.stringify({ value: "你".repeat(1400) })).body,
      4096,
    ),
  ).rejects.toMatchObject({ status: 413 });
});
it("cancels a stalled stream after its deadline", async () => {
  vi.useFakeTimers();
  const cancel = vi.fn();
  const stream = new ReadableStream<Uint8Array>({ cancel });
  const pending = expect(readJson(stream, 4096)).rejects.toMatchObject({
    status: 408,
  });
  await vi.advanceTimersByTimeAsync(5001);
  await pending;
  expect(cancel).toHaveBeenCalled();
});
