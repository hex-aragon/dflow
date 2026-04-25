/**
 * Email-preview HTML for the most recent matching order.
 * The UI renders this via iframe.srcdoc (but we can also serve it as text/html).
 */

import { NextRequest } from "next/server";
import { listRecentOrders, renderConfirmationEmailHtml, corsHeaders } from "@styleagent/shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const order = listRecentOrders(50).find((o) => o.order_id === params.id);
  if (!order) {
    return new Response("order not found", {
      status: 404,
      headers: { "content-type": "text/plain", ...corsHeaders() },
    });
  }
  return new Response(renderConfirmationEmailHtml(order), {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8", ...corsHeaders() },
  });
}
