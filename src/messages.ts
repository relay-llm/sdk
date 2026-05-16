import {
  AuthenticationError,
  BadRequestError,
  RateLimitError,
  RelayError,
  TimeoutError,
  UpstreamError,
} from "./errors.js";
import { parseSSE } from "./stream.js";
import type {
  MessageCreateParams,
  MessageResponse,
  StreamEvent,
} from "./types.js";

export interface MessagesClientOptions {
  apiKey: string;
  baseUrl: string;
  defaultHeaders?: Record<string, string>;
  fetch?: typeof fetch;
}

export class MessagesClient {
  constructor(private readonly opts: MessagesClientOptions) {}

  /**
   * Create a message. When `stream` is `false` (default) you get back a
   * concrete `MessageResponse`. When `stream` is `true` you get an async
   * iterable of typed stream events.
   */
  async create(params: MessageCreateParams & { stream?: false }): Promise<MessageResponse>;
  async create(
    params: MessageCreateParams & { stream: true },
  ): Promise<AsyncIterable<StreamEvent>>;
  async create(
    params: MessageCreateParams,
  ): Promise<MessageResponse | AsyncIterable<StreamEvent>> {
    const timeout = params.relay?.timeout ?? 30_000;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    const url = `${stripTrailingSlash(this.opts.baseUrl)}/v1/messages`;
    const doFetch = this.opts.fetch ?? globalThis.fetch;

    let res: Response;
    try {
      res = await doFetch(url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: params.stream ? "text/event-stream" : "application/json",
          authorization: `Bearer ${this.opts.apiKey}`,
          "x-relay-sdk-version": SDK_VERSION,
          ...(this.opts.defaultHeaders ?? {}),
        },
        body: JSON.stringify(params),
        signal: controller.signal,
      });
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        throw new TimeoutError(`Request exceeded ${timeout}ms.`, { cause: err });
      }
      throw new RelayError(`Network error: ${(err as Error).message}`, { cause: err });
    } finally {
      clearTimeout(timer);
    }

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw classifyHttpError(res.status, text, res.headers.get("x-request-id") ?? undefined);
    }

    if (params.stream) {
      if (!res.body) {
        throw new RelayError("Streaming requested but the response had no body.");
      }
      return parseSSE(res.body);
    }

    return (await res.json()) as MessageResponse;
  }
}

function stripTrailingSlash(s: string): string {
  return s.endsWith("/") ? s.slice(0, -1) : s;
}

function classifyHttpError(
  status: number,
  body: string,
  requestId: string | undefined,
): RelayError {
  const message = extractMessage(body) ?? `HTTP ${status}`;
  switch (status) {
    case 400:
      return new BadRequestError(message, { requestId });
    case 401:
    case 403:
      return new AuthenticationError(message, { requestId });
    case 429: {
      const retryAfter = Number.parseInt(extractRetryAfter(body) ?? "", 10);
      return new RateLimitError(message, {
        requestId,
        retryAfter: Number.isFinite(retryAfter) ? retryAfter : undefined,
      });
    }
    case 502:
    case 503:
    case 504:
      return new UpstreamError(message, { status, requestId });
    default:
      return new RelayError(message, { status, requestId });
  }
}

function extractMessage(body: string): string | undefined {
  try {
    const parsed = JSON.parse(body) as { error?: { message?: string } };
    return parsed.error?.message;
  } catch {
    return body || undefined;
  }
}

function extractRetryAfter(body: string): string | undefined {
  try {
    const parsed = JSON.parse(body) as { error?: { retry_after?: string | number } };
    const v = parsed.error?.retry_after;
    return v !== undefined ? String(v) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Stamped at build time via tsup `define`. Kept as a const so tree-shakers
 * inline it.
 */
export const SDK_VERSION = "0.0.1";
