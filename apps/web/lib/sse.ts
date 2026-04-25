/**
 * Browser-side SSE reader driven by fetch() so we can POST a JSON body and
 * still receive a stream of events. (EventSource only supports GET.)
 */

export interface SSEEvent {
  event: string;
  data: unknown;
}

export async function readPostSSE(
  url: string,
  body: unknown,
  onEvent: (e: SSEEvent) => void,
  onDone?: () => void,
  abortSignal?: AbortSignal,
): Promise<void> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "text/event-stream" },
    body: JSON.stringify(body),
    signal: abortSignal,
  });
  if (!res.ok || !res.body) {
    throw new Error(`SSE request failed: ${res.status}`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buffer.indexOf("\n\n")) !== -1) {
      const raw = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      const parsed = parseSSEBlock(raw);
      if (parsed) onEvent(parsed);
    }
  }
  onDone?.();
}

function parseSSEBlock(block: string): SSEEvent | null {
  const lines = block.split("\n");
  let event = "message";
  const dataParts: string[] = [];
  for (const line of lines) {
    if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:")) dataParts.push(line.slice(5).trim());
  }
  if (dataParts.length === 0) return null;
  const raw = dataParts.join("\n");
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    data = raw;
  }
  return { event, data };
}
