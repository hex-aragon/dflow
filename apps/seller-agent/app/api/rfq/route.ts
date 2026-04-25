import { NextRequest, NextResponse } from "next/server";
import { RFQSchema, type QuoteResponse, corsHeaders } from "@styleagent/shared";
import { findBestMatch, quoteFromProduct, DEFAULT_SELLER_ID } from "@/lib/inventory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const parsed = RFQSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_rfq", issues: parsed.error.flatten() },
      { status: 400, headers: corsHeaders() },
    );
  }
  const rfq = parsed.data;
  const sellerId = req.headers.get("x-seller-id") ?? DEFAULT_SELLER_ID;

  // Seller-side latency for realism: 120 — 480 ms.
  await new Promise((r) => setTimeout(r, 120 + Math.floor(Math.random() * 360)));

  const product = findBestMatch(rfq.intent, sellerId);
  if (!product) {
    const resp: QuoteResponse = {
      type: "NO_MATCH",
      no_match: {
        rfq_id: rfq.rfq_id,
        seller_agent_id: sellerId,
        reason: "out of stock or style mismatch",
      },
    };
    return NextResponse.json(resp, { headers: corsHeaders() });
  }

  const quote = quoteFromProduct({
    rfq_id: rfq.rfq_id,
    product,
    intent: rfq.intent,
    sellerId,
  });

  return NextResponse.json({ type: "QUOTE", quote } satisfies QuoteResponse, {
    headers: corsHeaders(),
  });
}
