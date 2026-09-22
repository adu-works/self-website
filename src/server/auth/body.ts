/** Bounded JSON reader for credentials and provider replies. Never logs raw bytes.
 * A byte cap works even without Content-Length; a deadline prevents an indefinitely slow stream.
 */
import "server-only";
import { AuthRequestError } from "./errors";
export async function readJson(
  body: ReadableStream<Uint8Array> | null,
  maxBytes: number,
): Promise<unknown> {
  if (!body) throw new AuthRequestError(400, "INVALID_REQUEST");
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new AuthRequestError(408, "REQUEST_TIMEOUT")),
      5000,
    );
  });
  try {
    while (true) {
      const { value, done } = await Promise.race([reader.read(), timeout]);
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) throw new AuthRequestError(413, "REQUEST_TOO_LARGE");
      chunks.push(value);
    }
    try {
      return JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      throw new AuthRequestError(400, "INVALID_REQUEST");
    }
  } finally {
    clearTimeout(timer);
    // Do not let an adversarial stream's cancellation delay the response.
    void reader.cancel().catch(() => {});
  }
}
