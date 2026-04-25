/**
 * Minimal SSE helpers for Next.js App Router (Node runtime).
 * Usage:
 *   const { stream, send, close } = createSSEStream();
 *   send("intent_parsed", { ... });
 *   return new Response(stream, { headers: sseHeaders });
 */

export const sseHeaders: HeadersInit = {
  "content-type": "text/event-stream; charset=utf-8",
  "cache-control": "no-cache, no-transform",
  connection: "keep-alive",
  "x-accel-buffering": "no",
  // CORS is permissive on purpose: web app (3000) reads SSE from buyer (3001)
  // and seller (3011) directly during the demo.
  "access-control-allow-origin": "*",
};

export function corsHeaders(extra: Record<string, string> = {}): HeadersInit {
  return {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type, x-payment-tx, x-payment-nonce, x-seller-id",
    ...extra,
  };
}

export function createSSEStream() {
  const encoder = new TextEncoder();
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  let closed = false;

  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      controller = c;
    },
    cancel() {
      closed = true;
    },
  });

  const send = (event: string, data: unknown) => {
    if (closed) return;
    const payload = typeof data === "string" ? data : JSON.stringify(data);
    try {
      controller.enqueue(encoder.encode(`event: ${event}\ndata: ${payload}\n\n`));
    } catch {
      closed = true;
    }
  };

  const close = () => {
    if (closed) return;
    closed = true;
    try {
      controller.close();
    } catch {
      // already closed
    }
  };

  const isClosed = () => closed;

  return { stream, send, close, isClosed };
}
