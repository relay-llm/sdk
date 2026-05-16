import { MessagesClient } from "./messages.js";

export interface RelayClientOptions {
  /** API key issued from the Relay dashboard. */
  apiKey?: string;
  /** Override the default `https://api.relay.dev` base URL. */
  baseUrl?: string;
  /** Extra headers attached to every request. */
  defaultHeaders?: Record<string, string>;
  /** Provide a custom fetch implementation (Node 18+ has a native one). */
  fetch?: typeof fetch;
}

const DEFAULT_BASE_URL = "https://api.relay.dev";

/**
 * The Relay client. Drop-in replacement for the Anthropic SDK shape with
 * reliability superpowers (retry, failover, caching) handled server-side.
 *
 * @example
 * ```ts
 * import { Relay } from "@relay-api/sdk";
 *
 * const llm = new Relay({ apiKey: process.env.RELAY_API_KEY });
 *
 * const reply = await llm.messages.create({
 *   model: "claude-sonnet-4-6",
 *   max_tokens: 1024,
 *   messages: [{ role: "user", content: "Hello" }],
 *   relay: { fallback: "gpt-4o", cache: "semantic", retries: 3 },
 * });
 * ```
 */
export class Relay {
  readonly messages: MessagesClient;

  constructor(opts: RelayClientOptions = {}) {
    const apiKey = opts.apiKey ?? readEnv("RELAY_API_KEY");
    if (!apiKey) {
      throw new Error(
        "Relay: missing API key. Pass { apiKey } or set RELAY_API_KEY.",
      );
    }
    const baseUrl = opts.baseUrl ?? readEnv("RELAY_BASE_URL") ?? DEFAULT_BASE_URL;
    this.messages = new MessagesClient({
      apiKey,
      baseUrl,
      defaultHeaders: opts.defaultHeaders,
      fetch: opts.fetch,
    });
  }
}

function readEnv(name: string): string | undefined {
  if (typeof process !== "undefined" && process.env) {
    return process.env[name];
  }
  return undefined;
}
