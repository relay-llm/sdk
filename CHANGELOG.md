# Changelog

All notable changes to `@relay-api/sdk` will be documented here.
This project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Initial SDK skeleton: `Relay` client with `messages.create()` (sync + streaming).
- Typed errors: `RelayError`, `AuthenticationError`, `RateLimitError`, `BadRequestError`, `UpstreamError`, `TimeoutError`.
- SSE stream parser for Anthropic-shape `text_delta` events.
- Vitest setup with unit tests for the client.
- tsup dual ESM/CJS build with type declarations.
