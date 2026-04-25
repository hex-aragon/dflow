/**
 * SSE stream of "Shopify" lifecycle events — the demo's right-hand panel
 * subscribes here to render the order-waterfall theatre.
 *
 * Route intentionally lives under /api/quote/stream so it can be reused for
 * quote negotiations later; today it pipes only shopify events.
 */

import { shopifyEvents, sseHeaders, createSSEStream, listRecentOrders } from "@styleagent/shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { stream, send, close, isClosed } = createSSEStream();

  // Send a snapshot of recent orders so late-joining UIs don't look empty.
  send("hello", { ok: true, at: new Date().toISOString() });
  for (const order of listRecentOrders(6).reverse()) {
    send("order:snapshot", order);
  }

  const handlers: Array<[string, (data: unknown) => void]> = [
    ["order:created", (d) => send("order:created", d)],
    ["email:sent", (d) => send("email:sent", d)],
    ["inventory:decremented", (d) => send("inventory:decremented", d)],
    ["shipping:label_created", (d) => send("shipping:label_created", d)],
    ["order:in_transit", (d) => send("order:in_transit", d)],
  ];
  for (const [event, handler] of handlers) shopifyEvents.on(event, handler);

  const heartbeat = setInterval(() => {
    if (isClosed()) {
      clearInterval(heartbeat);
      return;
    }
    send("ping", { ts: Date.now() });
  }, 15_000);

  req.signal.addEventListener("abort", () => {
    clearInterval(heartbeat);
    for (const [event, handler] of handlers) shopifyEvents.off(event, handler);
    close();
  });

  return new Response(stream, { headers: sseHeaders });
}
