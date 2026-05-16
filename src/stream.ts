import type { StreamEvent } from "./types.js";

/**
 * Parse a Server-Sent Events response body into typed Relay stream events.
 *
 * Mirrors the Anthropic streaming shape: events are JSON objects preceded by
 * a `data: ` prefix, separated by `\n\n`. Comment lines (`: keep-alive`) and
 * `event:` lines are ignored — the type is encoded inside the data payload.
 */
export async function* parseSSE(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<StreamEvent, void, unknown> {
  const reader = body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buf = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });

      let sep: number;
      while ((sep = buf.indexOf("\n\n")) !== -1) {
        const chunk = buf.slice(0, sep);
        buf = buf.slice(sep + 2);
        const event = parseChunk(chunk);
        if (event) yield event;
      }
    }
    if (buf.trim().length > 0) {
      const event = parseChunk(buf);
      if (event) yield event;
    }
  } finally {
    reader.releaseLock();
  }
}

function parseChunk(chunk: string): StreamEvent | null {
  const lines = chunk.split("\n");
  let dataLine = "";
  for (const line of lines) {
    if (line.startsWith("data:")) {
      dataLine += line.slice(5).trimStart();
    }
  }
  if (!dataLine || dataLine === "[DONE]") return null;
  try {
    return JSON.parse(dataLine) as StreamEvent;
  } catch {
    return null;
  }
}
