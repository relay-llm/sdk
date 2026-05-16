import { describe, it, expect, vi } from "vitest";
import { Relay, AuthenticationError, BadRequestError } from "../src/index.js";

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
    ...init,
  });
}

describe("Relay client", () => {
  it("throws on missing API key", () => {
    const prev = process.env.RELAY_API_KEY;
    delete process.env.RELAY_API_KEY;
    expect(() => new Relay()).toThrow(/missing API key/);
    if (prev !== undefined) process.env.RELAY_API_KEY = prev;
  });

  it("posts to /v1/messages with bearer auth", async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        id: "msg_1",
        type: "message",
        role: "assistant",
        model: "claude-sonnet-4-6",
        content: [{ type: "text", text: "hi" }],
        stop_reason: "end_turn",
        stop_sequence: null,
        usage: { input_tokens: 1, output_tokens: 1 },
      }),
    );
    const llm = new Relay({ apiKey: "test", fetch: fetchMock as never });
    const reply = await llm.messages.create({
      model: "claude-sonnet-4-6",
      messages: [{ role: "user", content: "hi" }],
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    const call = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(call[0]).toBe("https://api.relay.dev/v1/messages");
    expect(call[1].method).toBe("POST");
    expect((call[1].headers as Record<string, string>).authorization).toBe(
      "Bearer test",
    );
    expect(reply.content[0]).toEqual({ type: "text", text: "hi" });
  });

  it("classifies 401 as AuthenticationError", async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({ error: { message: "bad key" } }, { status: 401 }),
    );
    const llm = new Relay({ apiKey: "x", fetch: fetchMock as never });
    await expect(
      llm.messages.create({
        model: "claude-sonnet-4-6",
        messages: [{ role: "user", content: "hi" }],
      }),
    ).rejects.toBeInstanceOf(AuthenticationError);
  });

  it("classifies 400 as BadRequestError", async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({ error: { message: "bad input" } }, { status: 400 }),
    );
    const llm = new Relay({ apiKey: "x", fetch: fetchMock as never });
    await expect(
      llm.messages.create({
        model: "claude-sonnet-4-6",
        messages: [{ role: "user", content: "hi" }],
      }),
    ).rejects.toBeInstanceOf(BadRequestError);
  });
});
