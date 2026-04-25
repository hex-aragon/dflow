/**
 * The buyer-agent's main entry point.
 *
 * POST /api/chat with { message } returns an SSE stream the web UI subscribes
 * to. Events are emitted in the order the work happens so the UI can animate
 * each phase (intent → sellers → quotes → scoring → final).
 */

import { NextRequest } from "next/server";
import { nanoid } from "nanoid";
import {
  parseIntent,
  rankQuotes,
  createSSEStream,
  sseHeaders,
  generateNegotiationOpening,
  generateMatchExplanation,
  generateSellerPitch,
  generateBestRouteRecommendation,
  newAcpEnvelope,
  acpHeaders,
  type QuoteResponse,
  type RFQ,
  type Quote,
} from "@styleagent/shared";
import { SELLER_REGISTRY, getBuyerIdentity } from "@/lib/agents";
import { saveQuote } from "@/lib/quotes-store";

// Persona map mirrors apps/seller-agent/src/lib/inventory.ts
const SELLER_PERSONA: Record<string, "aggressive" | "warm" | "luxury"> = {
  "seller-ddm-a": "aggressive",
  "seller-ddm-b": "warm",
  "seller-ddm-c": "luxury",
};

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function sendRFQ(
  sellerEndpoint: string,
  sellerId: string,
  buyerAgentId: string,
  rfq: RFQ,
): Promise<QuoteResponse> {
  const url = `${sellerEndpoint.replace(/\/$/, "")}/api/rfq`;
  const env = newAcpEnvelope({
    conversationId: rfq.rfq_id,
    senderAgent: buyerAgentId,
    receiverAgent: sellerId,
    messageType: "RFQ",
  });
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-seller-id": sellerId,
      ...acpHeaders(env),
    },
    body: JSON.stringify(rfq),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    return {
      type: "NO_MATCH",
      no_match: { rfq_id: rfq.rfq_id, seller_agent_id: sellerId, reason: `HTTP ${res.status}` },
    };
  }
  return (await res.json()) as QuoteResponse;
}

interface CounterReply {
  seller_agent_id: string;
  seller_name: string;
  outcome: "accept" | "partial" | "reject";
  llm_discount_bp: number;
  applied_discount_bp: number;
  capped_by_floor: boolean;
  original_price_usdc: number;
  final_price_usdc: number;
  message: string;
  persona: string;
}

async function sendNegotiate(
  sellerEndpoint: string,
  sellerId: string,
  buyerAgentId: string,
  conversationId: string,
  body: { quote_id: string; original_price_usdc: number; buyer_message: string; language: "ko" | "en" },
): Promise<CounterReply | null> {
  const url = `${sellerEndpoint.replace(/\/$/, "")}/api/negotiate`;
  const env = newAcpEnvelope({
    conversationId,
    senderAgent: buyerAgentId,
    receiverAgent: sellerId,
    messageType: "NEGOTIATE",
  });
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-seller-id": sellerId,
        ...acpHeaders(env),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) return null;
    return (await res.json()) as CounterReply;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const { message } = (await req.json().catch(() => ({ message: "" }))) as { message?: string };
  const userText = (message ?? "").trim();
  const { stream, send, close } = createSSEStream();

  (async () => {
    try {
      send("user_message", { text: userText, at: new Date().toISOString() });

      // 1 — intent parsing (Flock.io when available, rule-based fallback)
      send("status", { step: "parsing_intent" });
      const intent = await parseIntent(userText || "casual shirt under $50");
      send("intent_parsed", intent);

      // 2 — seller discovery + LLM persona pitches (parallel)
      send("status", { step: "discovering_sellers" });
      const buyer = getBuyerIdentity();
      const buyerWallet = process.env.BUYER_AGENT_WALLET_ADDRESS ?? "0x0";
      const pitches = await Promise.all(
        SELLER_REGISTRY.map((s) =>
          generateSellerPitch({
            sellerName: s.name,
            persona: SELLER_PERSONA[s.agent_id] ?? "warm",
            language: intent.language,
          }).catch(() => null),
        ),
      );
      send("sellers_found", {
        count: SELLER_REGISTRY.length,
        sellers: SELLER_REGISTRY.map((s, i) => ({
          agent_id: s.agent_id,
          name: s.name,
          wallet: s.wallet,
          country: s.country,
          flag: s.flag,
          persona: SELLER_PERSONA[s.agent_id] ?? "warm",
          pitch: pitches[i] ?? null,
        })),
        adapter: process.env.ACP_DISABLE === "1" ? "acp-envelope-over-http" : "acp-preferred",
      });

      // 3 — broadcast RFQ in parallel
      const rfq: RFQ = {
        rfq_id: `rfq_${nanoid(10)}`,
        buyer_agent_id: buyer.agent_id,
        buyer_wallet: buyerWallet,
        intent,
        created_at: new Date().toISOString(),
      };

      for (const seller of SELLER_REGISTRY) {
        send("job_initiated", {
          rfq_id: rfq.rfq_id,
          seller_agent_id: seller.agent_id,
          seller_name: seller.name,
          at: new Date().toISOString(),
        });
      }

      const responses = await Promise.all(
        SELLER_REGISTRY.map(async (seller) => {
          const started = Date.now();
          try {
            const resp = await sendRFQ(seller.endpoint, seller.agent_id, buyer.agent_id, rfq);
            return { seller, resp, latency_ms: Date.now() - started };
          } catch (err) {
            return {
              seller,
              resp: {
                type: "NO_MATCH" as const,
                no_match: {
                  rfq_id: rfq.rfq_id,
                  seller_agent_id: seller.agent_id,
                  reason: (err as Error).message,
                },
              },
              latency_ms: Date.now() - started,
            };
          }
        }),
      );

      const quotes: Quote[] = [];
      const sellersById = new Map(SELLER_REGISTRY.map((s) => [s.agent_id, s]));
      for (const { seller, resp, latency_ms } of responses) {
        if (resp.type === "QUOTE") {
          const q: Quote = { ...resp.quote, seller_agent_id: seller.agent_id, seller_name: seller.name };
          saveQuote(q, seller.endpoint, seller.wallet);
          quotes.push(q);
          send("quote_received", { quote: q, latency_ms });
        } else {
          send("no_match_received", {
            seller_agent_id: seller.agent_id,
            seller_name: seller.name,
            reason: resp.no_match.reason,
            latency_ms,
          });
        }
      }

      if (quotes.length === 0) {
        send("final", {
          ok: false,
          reason: "All sellers declined — try loosening style or budget.",
          intent,
          quotes: [],
          ranked: [],
        });
        close();
        return;
      }

      // 3.5 — Match explanations (LLM, parallel, best-effort)
      send("status", { step: "explaining_matches" });
      const matchTexts = await Promise.all(
        quotes.map((q) =>
          generateMatchExplanation({
            intent: { category: intent.category, style_tags: intent.style_tags, language: intent.language },
            product: { title: q.title, tags: [] },
          }).catch(() => null),
        ),
      );
      quotes.forEach((q, i) => {
        if (matchTexts[i]) {
          (q as Quote & { match_reason?: string }).match_reason = matchTexts[i] ?? undefined;
          send("match_explained", { quote_id: q.quote_id, reason: matchTexts[i] });
        }
      });

      // 4 — initial rank
      let ranked = rankQuotes(quotes, intent);
      send("scoring_done", {
        round: "initial",
        ranked: ranked.map((r) => ({
          quote_id: r.quote.quote_id,
          score: r.score,
          breakdown: r.breakdown,
        })),
      });

      // 4.5 — Negotiation phase (LLM): ask the most expensive seller for a discount,
      // then in parallel poke the others. Emits negotiation_message events for the
      // UI's negotiation log.
      send("status", { step: "negotiating" });
      const sortedByPrice = [...quotes].sort((a, b) => b.price_usdc - a.price_usdc);
      const competingPrices = quotes.map((q) => q.price_usdc).sort((a, b) => a - b);

      const negotiationOutcomes: Array<{
        quote_id: string;
        new_price_usdc?: number;
        outcome: string;
      }> = [];

      for (const targetQuote of sortedByPrice) {
        const seller = sellersById.get(targetQuote.seller_agent_id);
        if (!seller) continue;
        const others = competingPrices.filter((p) => p !== targetQuote.price_usdc);
        const opening = await generateNegotiationOpening({
          intent,
          targetSellerName: seller.name,
          targetPriceUsdc: targetQuote.price_usdc,
          competingPrices: others.slice(0, 2),
        });
        send("negotiation_message", {
          from: "buyer",
          to: seller.agent_id,
          to_name: seller.name,
          message_type: "NEGOTIATE",
          text: opening,
          quote_id: targetQuote.quote_id,
        });
        const counter = await sendNegotiate(
          seller.endpoint,
          seller.agent_id,
          buyer.agent_id,
          rfq.rfq_id,
          {
            quote_id: targetQuote.quote_id,
            original_price_usdc: targetQuote.price_usdc,
            buyer_message: opening,
            language: intent.language,
          },
        );
        if (!counter) {
          send("negotiation_message", {
            from: seller.agent_id,
            from_name: seller.name,
            to: "buyer",
            message_type: "ERROR",
            text: "(seller unreachable for negotiation)",
            quote_id: targetQuote.quote_id,
          });
          continue;
        }
        send("negotiation_message", {
          from: seller.agent_id,
          from_name: seller.name,
          to: "buyer",
          message_type: "COUNTER",
          text: counter.message,
          quote_id: targetQuote.quote_id,
          outcome: counter.outcome,
          original_price_usdc: counter.original_price_usdc,
          final_price_usdc: counter.final_price_usdc,
          discount_bp_applied: counter.applied_discount_bp,
          capped_by_floor: counter.capped_by_floor,
          persona: counter.persona,
        });
        if (counter.final_price_usdc < targetQuote.price_usdc) {
          // Mutate the in-memory quote and its persisted form so /api/accept uses the new price
          const before = targetQuote.price_usdc;
          targetQuote.price_usdc = counter.final_price_usdc;
          (targetQuote as Quote & { negotiated_from?: number }).negotiated_from = before;
          // Customs duty is ad valorem — scale it with the negotiated price so
          // the landed-cost comparison and the LLM route picker see consistent numbers.
          if (
            typeof targetQuote.customs_fee_usdc === "number" &&
            before > 0 &&
            typeof targetQuote.shipping_fee_usdc === "number"
          ) {
            const customsRate = targetQuote.customs_fee_usdc / before;
            const newCustoms =
              Math.round(counter.final_price_usdc * customsRate * 1_000_000) / 1_000_000;
            targetQuote.customs_fee_usdc = newCustoms;
            targetQuote.total_landed_cost_usdc =
              Math.round(
                (counter.final_price_usdc + targetQuote.shipping_fee_usdc + newCustoms) *
                  1_000_000,
              ) / 1_000_000;
          }
          saveQuote(targetQuote, seller.endpoint, seller.wallet);
        }
        negotiationOutcomes.push({
          quote_id: targetQuote.quote_id,
          new_price_usdc: counter.final_price_usdc,
          outcome: counter.outcome,
        });
      }

      // 5 — re-rank with negotiated prices
      ranked = rankQuotes(quotes, intent);
      send("scoring_done", {
        round: "post_negotiation",
        ranked: ranked.map((r) => ({
          quote_id: r.quote.quote_id,
          score: r.score,
          breakdown: r.breakdown,
        })),
      });

      // 5.5 — Best cross-border route recommendation (LLM)
      send("status", { step: "computing_best_route" });
      const bestRoute = await generateBestRouteRecommendation({
        intent: { language: intent.language, style_tags: intent.style_tags },
        candidates: quotes
          .filter((q) => typeof q.total_landed_cost_usdc === "number")
          .map((q) => ({
            seller_name: q.seller_name,
            origin_country: q.origin_country ?? "??",
            origin_country_flag: q.origin_country_flag ?? "🌐",
            price_usdc: q.price_usdc,
            shipping_fee_usdc: q.shipping_fee_usdc ?? 0,
            customs_fee_usdc: q.customs_fee_usdc ?? 0,
            total_landed_cost_usdc: q.total_landed_cost_usdc ?? q.price_usdc,
            ship_days: q.ship_days,
          })),
      }).catch(() => null);
      if (bestRoute) {
        const pickedQuote =
          quotes.find((q) => q.seller_name === bestRoute.picked_seller_name) ??
          quotes[0];
        send("best_route", {
          picked_seller_name: bestRoute.picked_seller_name,
          picked_quote_id: pickedQuote?.quote_id,
          reason: bestRoute.reason,
          candidates: quotes.map((q) => ({
            seller_name: q.seller_name,
            country: q.origin_country,
            flag: q.origin_country_flag,
            price_usdc: q.price_usdc,
            shipping_fee_usdc: q.shipping_fee_usdc,
            customs_fee_usdc: q.customs_fee_usdc,
            total_landed_cost_usdc: q.total_landed_cost_usdc,
            ship_days: q.ship_days,
          })),
        });
      }

      // 6 — final snapshot with everything the UI needs
      send("final", {
        ok: true,
        rfq_id: rfq.rfq_id,
        intent,
        quotes,
        ranked: ranked.map((r) => ({
          quote: r.quote,
          score: r.score,
          breakdown: r.breakdown,
        })),
        negotiation: negotiationOutcomes,
        best_route: bestRoute,
      });
      close();
    } catch (err) {
      send("error", { message: (err as Error).message });
      close();
    }
  })();

  return new Response(stream, { headers: sseHeaders });
}
