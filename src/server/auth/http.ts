/** Auth HTTP boundary; dependencies are injected for tests, production wiring is runtime.ts.
 * Cookie serialization accepts only server-generated hex tokens; all responses disable caching.
 * Login CSRF: exact Origin + JSON + required custom header (no cross-origin CORS grant).
 */
import "server-only";
import { credentialsSchema } from "./provider";
import { readJson } from "./body";
import { AuthRequestError } from "./errors";
import type { WriteRequest } from "./session";
interface BrowserSessions {
  create(
    proof: unknown,
  ): Promise<{ token: string; csrfToken: string; expiresAt: Date }>;
  authenticate(token: unknown): Promise<{ subject: string }>;
  logout(request: WriteRequest): Promise<void>;
}
/** Build a uniform, non-cacheable JSON response. No raw dependency exception is serialized. */
export function authResponse(body: object, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
    },
  });
}
export function createAuthHandlers(options: {
  origin: string;
  secure: boolean;
  session: BrowserSessions;
  consumeAttempt: () => Promise<boolean>;
}) {
  const prefix = options.secure ? "__Host-" : "";
  const sessionName = prefix + "self_session";
  function cookieToken(request: Request) {
    const parts = (request.headers.get("cookie") ?? "")
      .split(";")
      .map((value) => value.trim());
    const matches = parts.filter((value) =>
      value.startsWith(sessionName + "="),
    );
    if (matches.length !== 1)
      throw new AuthRequestError(401, "UNAUTHENTICATED");
    const token = matches[0].slice(sessionName.length + 1);
    if (!/^[a-f0-9]{64}$/.test(token))
      throw new AuthRequestError(401, "UNAUTHENTICATED");
    return token;
  }
  function guardWrite(request: Request) {
    if (
      request.method !== "POST" ||
      request.headers.get("origin") !== options.origin ||
      request.headers.get("x-auth-request") !== "1" ||
      request.headers
        .get("content-type")
        ?.split(";", 1)[0]
        .trim()
        .toLowerCase() !== "application/json"
    )
      throw new AuthRequestError(403, "FORBIDDEN");
  }
  function setCookies(
    response: Response,
    token: string,
    csrf: string,
    maxAge: number,
  ) {
    for (const [name, value, httpOnly] of [
      [sessionName, token, true],
      [prefix + "self_csrf", csrf, false],
    ] as const) {
      if (maxAge > 0 && !/^[a-f0-9]{64}$/.test(value))
        throw new Error("Invalid issued token");
      response.headers.append(
        "set-cookie",
        `${name}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Strict${options.secure ? "; Secure" : ""}${httpOnly ? "; HttpOnly" : ""}`,
      );
    }
    return response;
  }
  async function safe(run: () => Promise<Response>) {
    try {
      return await run();
    } catch (error) {
      if (error instanceof AuthRequestError) {
        const response = authResponse({ error: error.code }, error.status);
        if (error.status === 429) response.headers.set("retry-after", "600");
        return response;
      }
      if (
        error instanceof Error &&
        ["UNAUTHENTICATED", "FORBIDDEN"].includes(error.message)
      )
        return authResponse(
          { error: error.message },
          error.message === "UNAUTHENTICATED" ? 401 : 403,
        );
      return authResponse({ error: "AUTH_UNAVAILABLE" }, 503);
    }
  }
  return {
    login: (request: Request) =>
      safe(async () => {
        guardWrite(request);
        const body = credentialsSchema.safeParse(
          await readJson(request.body, 4096),
        );
        if (!body.success) throw new AuthRequestError(400, "INVALID_REQUEST");
        if (!(await options.consumeAttempt()))
          throw new AuthRequestError(429, "RATE_LIMITED");
        const issued = await options.session.create(body.data);
        const maxAge = Math.max(
          0,
          Math.min(
            3600,
            Math.floor((issued.expiresAt.getTime() - Date.now()) / 1000),
          ),
        );
        if (maxAge === 0) throw new Error("Expired issuance");
        return setCookies(
          authResponse({ authenticated: true }),
          issued.token,
          issued.csrfToken,
          maxAge,
        );
      }),
    current: (request: Request) =>
      safe(async () => {
        await options.session.authenticate(cookieToken(request));
        return authResponse({ authenticated: true });
      }),
    logout: (request: Request) =>
      safe(async () => {
        guardWrite(request);
        const token = cookieToken(request);
        try {
          await options.session.logout({
            token,
            csrfToken: request.headers.get("x-csrf-token"),
            origin: request.headers.get("origin"),
            method: "POST",
          });
        } catch (error) {
          if (!(error instanceof Error && error.message === "UNAUTHENTICATED"))
            throw error;
        }
        return setCookies(authResponse({ authenticated: false }), "", "", 0);
      }),
  };
}
