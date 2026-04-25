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
  type QuoteResponse,
  type RFQ,
  type Quote,
} from "@styleagent/shared";
import { SELLER_REGISTRY, getBuyerIdentity } from "@/lib/agents";
import { saveQuote } from "@/lib/quotes-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function sendRFQ(
  sellerEndpoint: string,
  sellerId: string,
  rfq: RFQ,
): Promise<QuoteResponse> {
  const url = `${sellerEndpoint.replace(/\/$/, "")}/api/rfq`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-seller-id": sellerId },
    body: JSON.stringify(rfq),
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) {
    return {
      type: "NO_MATCH",
      no_match: { rfq_id: rfq.rfq_id, seller_agent_id: sellerId, reason: `HTTP ${res.status}` },
    };
  }
  return (await res.json()) as QuoteResponse;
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

      // 2 — seller discovery
      send("status", { step: "discovering_sellers" });
      const buyer = getBuyerIdentity();
      const buyerWallet = process.env.BUYER_AGENT_WALLET_ADDRESS ?? "0x0";
      send("sellers_found", {
        count: SELLER_REGISTRY.length,
        sellers: SELLER_REGISTRY.map((s) => ({
          agent_id: s.agent_id,
          name: s.name,
          wallet: s.wallet,
        })),
        adapter: process.env.ACP_DISABLE === "1" ? "http-fallback" : "acp-preferred",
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
            const resp = await sendRFQ(seller.endpoint, seller.agent_id, rfq);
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

      // 4 — rank
      const ranked = rankQuotes(quotes, intent);
      send("scoring_done", {
        ranked: ranked.map((r) => ({
          quote_id: r.quote.quote_id,
          score: r.score,
          breakdown: r.breakdown,
        })),
      });

      // 5 — final snapshot with everything the UI needs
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
      });
      close();
    } catch (err) {
      send("error", { message: (err as Error).message });
      close();
    }
  })();

  return new Response(stream, { headers: sseHeaders });
}
