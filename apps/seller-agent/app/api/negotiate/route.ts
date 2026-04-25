/**
 * POST /api/negotiate
 * Body: { quote_id, original_price_usdc, buyer_message, language? }
 * Headers: x-seller-id, ACP envelope
 *
 * Returns the seller's counter-offer message (LLM-generated using the seller's
 * persona) plus the resulting price after applying the negotiated discount,
 * clamped to the seller's negotiation floor.
 */

import { NextRequest, NextResponse } from "next/server";
import {
  corsHeaders,
  generateCounterOffer,
  acpHeaders,
  newAcpEnvelope,
  readAcpEnvelopeFromHeaders,
} from "@styleagent/shared";
import { getSellerProfile, DEFAULT_SELLER_ID } from "@/lib/inventory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

export async function POST(req: NextRequest) {
  const sellerId = req.headers.get("x-seller-id") ?? DEFAULT_SELLER_ID;
  const profile = getSellerProfile(sellerId);
  const incoming = readAcpEnvelopeFromHeaders(req.headers);

  const body = (await req.json().catch(() => ({}))) as {
    quote_id?: string;
    original_price_usdc?: number;
    buyer_message?: string;
    language?: "ko" | "en";
  };
  if (
    !body.quote_id ||
    typeof body.original_price_usdc !== "number" ||
    !body.buyer_message
  ) {
    return NextResponse.json(
      { error: "quote_id, original_price_usdc, buyer_message required" },
      { status: 400, headers: corsHeaders() },
    );
  }

  const counter = await generateCounterOffer({
    sellerName: profile.name,
    persona: profile.persona,
    originalPriceUsdc: body.original_price_usdc,
    buyerMessage: body.buyer_message,
    language: body.language ?? "en",
  });

  // Clamp the LLM's discount to the seller's policy floor.
  const appliedBp = Math.min(counter.discount_bp, profile.negotiation_floor_bp);
  const finalPriceUsdc =
    Math.round(body.original_price_usdc * (1 - appliedBp / 10000) * 1_000_000) /
    1_000_000;

  const replyEnv = newAcpEnvelope({
    conversationId: incoming?.conversation_id ?? body.quote_id,
    senderAgent: profile.seller_id,
    receiverAgent: incoming?.sender_agent ?? "buyer",
    messageType: "COUNTER",
  });

  return NextResponse.json(
    {
      seller_agent_id: profile.seller_id,
      seller_name: profile.name,
      persona: profile.persona,
      outcome: counter.outcome,
      llm_discount_bp: counter.discount_bp,
      applied_discount_bp: appliedBp,
      capped_by_floor: counter.discount_bp > profile.negotiation_floor_bp,
      original_price_usdc: body.original_price_usdc,
      final_price_usdc: finalPriceUsdc,
      message: counter.message,
      acp: replyEnv,
    },
    { headers: { ...corsHeaders(), ...acpHeaders(replyEnv) } },
  );
}
