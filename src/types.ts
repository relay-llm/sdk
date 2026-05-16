/** Public types for the Relay SDK. */

export type RelayProvider = "anthropic" | "openai" | "mistral" | "google";

export type CachePolicy = "exact" | "semantic" | false;

export interface RelayConfig {
  /** Provider to fall back to if the primary is unhealthy. */
  fallback?: string;
  /** Cache policy for this request. Default `false`. */
  cache?: CachePolicy;
  /** Max retry attempts before giving up. Default 3. */
  retries?: number;
  /** Request timeout in milliseconds. Default 30_000. */
  timeout?: number;
  /** Force a specific upstream provider, bypassing routing. */
  provider?: RelayProvider;
}

export interface MessageContent {
  type: "text";
  text: string;
}

export interface Message {
  role: "user" | "assistant" | "system";
  content: string | MessageContent[];
}

export interface MessageCreateParams {
  model: string;
  messages: Message[];
  max_tokens?: number;
  temperature?: number;
  top_p?: number;
  top_k?: number;
  stop_sequences?: string[];
  system?: string;
  stream?: boolean;
  /** Relay-specific options. Ignored by upstream providers. */
  relay?: RelayConfig;
}

export interface Usage {
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens?: number;
  cache_creation_tokens?: number;
}

export interface MessageResponse {
  id: string;
  type: "message";
  role: "assistant";
  model: string;
  content: MessageContent[];
  stop_reason: "end_turn" | "max_tokens" | "stop_sequence" | "tool_use" | null;
  stop_sequence: string | null;
  usage: Usage;
  /** Relay metadata about how the response was delivered. */
  relay?: {
    provider: RelayProvider;
    cached: boolean;
    retries: number;
    latency_ms: number;
    failover: boolean;
  };
}

export type StreamEvent =
  | { type: "message_start"; message: Partial<MessageResponse> }
  | { type: "content_block_start"; index: number; content_block: MessageContent }
  | {
      type: "content_block_delta";
      index: number;
      delta: { type: "text_delta"; text: string };
    }
  | { type: "content_block_stop"; index: number }
  | {
      type: "message_delta";
      delta: { stop_reason: string | null };
      usage: Partial<Usage>;
    }
  | { type: "message_stop" }
  | { type: "ping" }
  | { type: "error"; error: { type: string; message: string } };
