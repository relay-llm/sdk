/** Base class for all Relay SDK errors. */
export class RelayError extends Error {
  readonly status?: number;
  readonly code?: string;
  readonly requestId?: string;

  constructor(
    message: string,
    options: { status?: number; code?: string; requestId?: string; cause?: unknown } = {},
  ) {
    super(message);
    this.name = "RelayError";
    this.status = options.status;
    this.code = options.code;
    this.requestId = options.requestId;
    if (options.cause !== undefined) {
      (this as { cause?: unknown }).cause = options.cause;
    }
  }
}

export class AuthenticationError extends RelayError {
  constructor(message = "Invalid Relay API key.", opts?: ConstructorParameters<typeof RelayError>[1]) {
    super(message, { ...opts, status: 401, code: "authentication_error" });
    this.name = "AuthenticationError";
  }
}

export class RateLimitError extends RelayError {
  readonly retryAfter?: number;
  constructor(
    message = "Rate limit exceeded.",
    opts?: ConstructorParameters<typeof RelayError>[1] & { retryAfter?: number },
  ) {
    super(message, { ...opts, status: 429, code: "rate_limit" });
    this.name = "RateLimitError";
    this.retryAfter = opts?.retryAfter;
  }
}

export class BadRequestError extends RelayError {
  constructor(message: string, opts?: ConstructorParameters<typeof RelayError>[1]) {
    super(message, { ...opts, status: 400, code: "bad_request" });
    this.name = "BadRequestError";
  }
}

export class UpstreamError extends RelayError {
  constructor(
    message: string,
    opts?: ConstructorParameters<typeof RelayError>[1] & { provider?: string },
  ) {
    super(message, { ...opts, code: "upstream_error" });
    this.name = "UpstreamError";
  }
}

export class TimeoutError extends RelayError {
  constructor(message = "Request timed out.", opts?: ConstructorParameters<typeof RelayError>[1]) {
    super(message, { ...opts, code: "timeout" });
    this.name = "TimeoutError";
  }
}
