/** Internal typed errors; HTTP maps only these safe codes, never raw provider or driver messages. */
export class AuthUnavailable extends Error {
  constructor() {
    super("AUTH_UNAVAILABLE");
  }
}
export class AuthRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
  ) {
    super(code);
  }
}
