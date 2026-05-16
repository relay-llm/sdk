# @relay-api/sdk

> The reliable delivery layer for LLM APIs. One line of code adds auto retry, provider failover, and caching to every call you make to Anthropic, OpenAI, or any other supported model.

[![npm](https://img.shields.io/npm/v/@relay-api/sdk.svg)](https://www.npmjs.com/package/@relay-api/sdk)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## Why

Every team building on LLM APIs ends up rewriting the same reliability code:

- Exponential backoff with jitter for 5xx and 429
- Failover from Anthropic to OpenAI (or back) when one is degraded
- Caching identical prompts so you don't pay twice
- Streaming-safe wrappers around all of the above

Relay handles it at the edge. You get the same SDK shape you already know.

## Install

```bash
npm install @relay-api/sdk
```

## Quickstart

```ts
import { Relay } from "@relay-api/sdk";

const llm = new Relay({ apiKey: process.env.RELAY_API_KEY });

const reply = await llm.messages.create({
  model: "claude-sonnet-4-6",
  max_tokens: 1024,
  messages: [{ role: "user", content: "Why is the sky blue?" }],
  relay: {
    fallback: "gpt-4o",
    cache: "semantic",
    retries: 3,
  },
});

console.log(reply.content[0]);
```

## Streaming

```ts
const stream = await llm.messages.create({
  model: "claude-sonnet-4-6",
  max_tokens: 1024,
  messages: [{ role: "user", content: "Tell me a story." }],
  stream: true,
});

for await (const event of stream) {
  if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
    process.stdout.write(event.delta.text);
  }
}
```

## The `relay` field

Every request can carry a `relay` object that tells the proxy how to behave:

| Field      | Type      | Default          | Description                                                         |
| ---------- | --------- | ---------------- | ------------------------------------------------------------------- |
| `fallback` | `string`  | none             | Model to retry against when the primary is unhealthy.               |
| `cache`    | `"exact" \| "semantic" \| false` | `false` | Cache policy. `semantic` requires the Hobby plan or higher. |
| `retries`  | `number`  | `3`              | Max retry attempts before surfacing the error.                      |
| `timeout`  | `number`  | `30000`          | Request timeout in milliseconds.                                    |
| `provider` | `"anthropic" \| "openai" \| ...` | auto | Force a specific upstream; bypass automatic routing.       |

## Error handling

The SDK throws typed errors so you can react precisely:

```ts
import {
  AuthenticationError,
  BadRequestError,
  RateLimitError,
  TimeoutError,
  UpstreamError,
  RelayError,
} from "@relay-api/sdk";

try {
  await llm.messages.create({ /* ... */ });
} catch (err) {
  if (err instanceof RateLimitError) {
    console.log("Retry after", err.retryAfter);
  } else if (err instanceof TimeoutError) {
    // raise telemetry
  } else if (err instanceof RelayError) {
    console.error(err.status, err.message);
  }
}
```

## Configuration

```ts
new Relay({
  apiKey: "rly_...",
  baseUrl: "https://api.relay.dev", // defaults; override for self-host
  defaultHeaders: { "x-team-id": "team_abc" },
  fetch: customFetch, // optional, defaults to global fetch
});
```

Environment variables (read automatically):

- `RELAY_API_KEY`
- `RELAY_BASE_URL`

## Versioning

We follow [semver](https://semver.org). Breaking changes will bump the major version and ship with a migration guide in [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE) © Relay
