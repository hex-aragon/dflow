"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChatPanel, type ChatMessage } from "@/components/ChatPanel";
import { NegotiationLog, type LogEntry } from "@/components/NegotiationLog";
import { QuoteCard, type QuoteVM } from "@/components/QuoteCard";
import { WalletBadge } from "@/components/WalletBadge";
import { PaymentModal, type PaymentTrace } from "@/components/PaymentModal";
import { EmailDrawer } from "@/components/EmailDrawer";
import { ShopifyAdminPanel } from "@/components/ShopifyAdminPanel";
import { readPostSSE } from "@/lib/sse";

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [quotes, setQuotes] = useState<QuoteVM[]>([]);
  const [intent, setIntent] = useState<null | {
    category: string;
    style_tags: string[];
    budget_usdc: number;
    size: string;
  }>(null);
  const [chatBusy, setChatBusy] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentTrace, setPaymentTrace] = useState<PaymentTrace>({});
  const [payingId, setPayingId] = useState<string | null>(null);
  const [confirmedIds, setConfirmedIds] = useState<Set<string>>(new Set());
  const [emailSrc, setEmailSrc] = useState<string | null>(null);

  const msgId = useRef(1);
  const logId = useRef(1);

  const pushMsg = useCallback((who: ChatMessage["who"], text: string) => {
    setMessages((m) => [...m, { id: msgId.current++, who, text }]);
  }, []);
  const pushLog = useCallback((kind: LogEntry["kind"], text: string) => {
    setLog((l) => [...l, { id: logId.current++, kind, text }]);
  }, []);

  const resetForNewChat = () => {
    setLog([]);
    setQuotes([]);
    setIntent(null);
    setConfirmedIds(new Set());
  };

  const handleSubmit = useCallback(
    async (text: string) => {
      pushMsg("user", text);
      pushMsg("agent", "Parsing your intent and discovering sellers on the ACP cluster…");
      resetForNewChat();
      setChatBusy(true);
      pushLog("muted", `> POST /api/buyer/chat  message="${text}"`);

      try {
        await readPostSSE(
          "/api/buyer/chat",
          { message: text },
          (e) => handleChatEvent(e.event, e.data),
          () => setChatBusy(false),
        );
      } catch (err) {
        pushLog("error", `✗ chat stream failed: ${(err as Error).message}`);
        pushMsg("agent", `Failed to reach the buyer agent: ${(err as Error).message}`);
        setChatBusy(false);
      }
    },
    [pushMsg, pushLog],
  );

  const handleChatEvent = useCallback(
    (evt: string, data: any) => {
      switch (evt) {
        case "status":
          pushLog("muted", `· ${data.step}`);
          break;
        case "intent_parsed":
          setIntent(data);
          pushLog(
            "intent",
            `[Flock/qwen3] intent → category=${data.category} budget=$${data.budget_usdc} size=${data.size} tags=[${(data.style_tags ?? []).join(", ")}]`,
          );
          break;
        case "sellers_found":
          pushLog(
            "sellers",
            `[ACP/${data.adapter}] discovered ${data.count} seller agents on cluster:commerce`,
          );
          (data.sellers ?? []).forEach((s: any) => {
            const flag = s.flag ? `${s.flag} ` : "";
            pushLog("sellers", `  · ${flag}${s.agent_id}  ${s.name} [${s.persona}]`);
            if (s.pitch) pushLog("sellers", `    💬 ${s.pitch}`);
          });
          break;
        case "match_explained":
          pushLog("intent", `[Flock] match ${data.quote_id}: ${data.reason}`);
          setQuotes((cur) =>
            cur.map((q) =>
              q.quote_id === data.quote_id ? { ...q, match_reason: data.reason } : q,
            ),
          );
          break;
        case "negotiation_message": {
          const fromTag = data.from === "buyer" ? "Buyer" : (data.from_name ?? data.from);
          const toTag = data.to === "buyer" ? "Buyer" : data.to;
          if (data.message_type === "NEGOTIATE") {
            pushLog("rfq", `[NEGOTIATE] ${fromTag} → ${toTag}`);
            pushLog("muted", `    💬 "${data.text}"`);
          } else if (data.message_type === "COUNTER") {
            const tag = data.outcome === "reject" ? "REJECT" : data.outcome === "accept" ? "ACCEPT" : "COUNTER";
            const priceStr =
              typeof data.final_price_usdc === "number"
                ? `  $${data.original_price_usdc.toFixed(6)} → $${data.final_price_usdc.toFixed(6)} (-${data.discount_bp_applied}bp${data.capped_by_floor ? ", capped" : ""})`
                : "";
            pushLog(
              data.outcome === "reject" ? "nomatch" : "quote",
              `[${tag}] ${fromTag} → Buyer  [${data.persona}]${priceStr}`,
            );
            pushLog("muted", `    💬 "${data.text}"`);
            if (typeof data.final_price_usdc === "number") {
              setQuotes((cur) =>
                cur.map((q) => {
                  if (q.quote_id !== data.quote_id) return q;
                  // Recompute landed cost when price changes — customs scales with price.
                  let customs = q.customs_fee_usdc;
                  let landed = q.total_landed_cost_usdc;
                  if (
                    typeof q.customs_fee_usdc === "number" &&
                    typeof q.shipping_fee_usdc === "number" &&
                    q.price_usdc > 0
                  ) {
                    const rate = q.customs_fee_usdc / q.price_usdc;
                    customs =
                      Math.round(data.final_price_usdc * rate * 1_000_000) / 1_000_000;
                    landed =
                      Math.round(
                        (data.final_price_usdc + q.shipping_fee_usdc + customs) *
                          1_000_000,
                      ) / 1_000_000;
                  }
                  return {
                    ...q,
                    price_usdc: data.final_price_usdc,
                    negotiated_from: data.original_price_usdc,
                    customs_fee_usdc: customs,
                    total_landed_cost_usdc: landed,
                  };
                }),
              );
            }
          } else {
            pushLog("nomatch", `[${data.message_type}] ${fromTag}: ${data.text}`);
          }
          break;
        }
        case "job_initiated":
          pushLog(
            "rfq",
            `[RFQ] → ${data.seller_agent_id}  rfq_id=${data.rfq_id}`,
          );
          break;
        case "quote_received": {
          const q = data.quote;
          pushLog(
            "quote",
            `[QUOTE] ← ${q.seller_agent_id}  ${q.sku} "${q.title}" @ $${q.price_usdc} (ship ${q.ship_days}d, ${data.latency_ms}ms)`,
          );
          setQuotes((cur) => [
            ...cur,
            {
              quote_id: q.quote_id,
              sku: q.sku,
              title: q.title,
              image_url: q.image_url,
              price_usdc: q.price_usdc,
              stock: q.stock,
              ship_days: q.ship_days,
              size: q.size,
              seller_name: q.seller_name,
              seller_wallet: q.seller_wallet,
              seller_note: q.seller_note,
              origin_country: q.origin_country,
              origin_country_flag: q.origin_country_flag,
              customs_fee_usdc: q.customs_fee_usdc,
              shipping_fee_usdc: q.shipping_fee_usdc,
              total_landed_cost_usdc: q.total_landed_cost_usdc,
            },
          ]);
          break;
        }
        case "no_match_received":
          pushLog(
            "nomatch",
            `[NO_MATCH] ← ${data.seller_agent_id}  reason="${data.reason}" (${data.latency_ms}ms)`,
          );
          break;
        case "best_route": {
          pushLog("success", `[Flock/route] 🌐 picked: ${data.picked_seller_name}`);
          pushLog("muted", `    💡 ${data.reason}`);
          (data.candidates ?? []).forEach((c: any) =>
            pushLog(
              "muted",
              `    ${c.flag ?? "🌐"} ${c.seller_name}: item ${c.price_usdc?.toFixed(6)} + ship ${c.shipping_fee_usdc?.toFixed(6)} + customs ${c.customs_fee_usdc?.toFixed(6)} = ${c.total_landed_cost_usdc?.toFixed(6)} USDC (${c.ship_days}d)`,
            ),
          );
          break;
        }
        case "scoring_done": {
          const ranked = data.ranked as Array<{ quote_id: string; score: number }>;
          const roundTag = data.round === "post_negotiation" ? "post-negotiation" : "initial";
          if (ranked.length > 0) {
            pushLog(
              "success",
              `[score:${roundTag}] winner=${ranked[0].quote_id} (${ranked[0].score.toFixed(3)})`,
            );
          }
          setQuotes((cur) => {
            const scoreMap = new Map(ranked.map((r) => [r.quote_id, r.score]));
            const best = ranked[0]?.quote_id;
            return cur
              .map((q) => ({
                ...q,
                score: scoreMap.get(q.quote_id),
                isBest: q.quote_id === best,
              }))
              .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
          });
          break;
        }
        case "final":
          if (data.ok) {
            pushMsg(
              "agent",
              `Got ${data.quotes?.length ?? 0} quotes. Pick one on the right — I'll handle x402 settlement.`,
            );
          } else {
            pushMsg("agent", data.reason ?? "No sellers matched. Try loosening the filters.");
            pushLog("error", `✗ ${data.reason ?? "no match"}`);
          }
          break;
        case "error":
          pushLog("error", `✗ ${data.message}`);
          pushMsg("agent", `Error: ${data.message}`);
          break;
        default:
          break;
      }
    },
    [pushLog, pushMsg],
  );

  const handleBuy = useCallback(
    async (quoteId: string) => {
      setPayingId(quoteId);
      setPaymentOpen(true);
      setPaymentTrace({ accepted: true });
      pushLog("pay", `> POST /api/buyer/accept  quote_id=${quoteId}`);

      try {
        await readPostSSE(
          "/api/buyer/accept",
          { quote_id: quoteId },
          (e) => handleAcceptEvent(e.event, e.data),
          () => {
            setPayingId(null);
          },
        );
      } catch (err) {
        setPaymentTrace((t) => ({ ...t, error: (err as Error).message }));
        setPayingId(null);
      }
    },
    [pushLog],
  );

  const handleAcceptEvent = useCallback(
    (evt: string, data: any) => {
      switch (evt) {
        case "order_sent":
          pushLog("pay", `[order] → ${data.url} (no payment header yet)`);
          break;
        case "x402_challenge":
          pushLog(
            "pay",
            `[x402] 402 ← seller  amount=${data.amount_usdc} USDC  pay_to=${data.pay_to}  nonce=${data.nonce}`,
          );
          setPaymentTrace((t) => ({ ...t, x402_challenge: data }));
          break;
        case "payment_initiated":
          pushLog(
            "pay",
            `[AgentKit] signing USDC transfer on ${data.mode.toUpperCase()} …  ${data.amount_usdc} USDC → ${data.to}`,
          );
          setPaymentTrace((t) => ({ ...t, payment_initiated: true }));
          break;
        case "payment_confirmed":
          pushLog(
            "success",
            `[tx] ${data.tx_hash}  block=${data.block_number ?? "?"}  ${data.mode === "demo" ? "(DEMO)" : "(LIVE)"}`,
          );
          setPaymentTrace((t) => ({ ...t, payment_confirmed: data }));
          break;
        case "order_created": {
          const tag = data.source === "shopify" ? "shopify·LIVE" : "shopify·mock";
          pushLog(
            "success",
            `[${tag}] order #${data.order_number} created  EMS=${data.ems_tracking}  ETA=${data.estimated_delivery_days}d`,
          );
          if (data.order_admin_url) {
            pushLog("muted", `    🔗 admin: ${data.order_admin_url}`);
          }
          setPaymentTrace((t) => ({ ...t, order_created: data }));
          setConfirmedIds((cur) => {
            const next = new Set(cur);
            if (payingId) next.add(payingId);
            return next;
          });
          break;
        }
        case "reputation_recording":
          pushLog("rfq", `[ERC-8004] recording interaction with ${data.seller_agent_wallet}…`);
          break;
        case "reputation_recorded":
          pushLog(
            "success",
            `[ERC-8004 tx] ${data.tx_hash}  block=${data.block_number ?? "?"}  registry=${data.registry}`,
          );
          break;
        case "reputation_updated":
          pushLog(
            "intent",
            `[ERC-8004] seller now has ${data.interactionCount} deals · ${data.totalVolumeUsdc.toFixed(6)} USDC volume`,
          );
          break;
        case "style_brief":
          pushLog("intent", `[Flock] Style brief:`);
          (data.text ?? "").split("\n").forEach((ln: string) => {
            if (ln.trim()) pushLog("muted", `    ${ln}`);
          });
          break;
        case "final":
          pushLog("muted", `· done`);
          break;
        case "error":
          pushLog("error", `✗ ${data.message ?? "error"}`);
          setPaymentTrace((t) => ({ ...t, error: data.message ?? "error" }));
          break;
        default:
          break;
      }
    },
    [pushLog, payingId],
  );

  const buyStateFor = (quoteId: string): "idle" | "paying" | "confirmed" =>
    confirmedIds.has(quoteId) ? "confirmed" : payingId === quoteId ? "paying" : "idle";

  const intentSummary = useMemo(() => {
    if (!intent) return null;
    return (
      <>
        <span className="intent-chip">cat: {intent.category}</span>
        <span className="intent-chip">≤ {intent.budget_usdc} USDC</span>
        <span className="intent-chip">size {intent.size}</span>
        {(intent.style_tags ?? []).map((t: string) => (
          <span key={t} className="intent-chip">{t}</span>
        ))}
      </>
    );
  }, [intent]);

  const [streamUrl, setStreamUrl] = useState("/api/seller/quote/stream");
  useEffect(() => {
    // After hydration, optionally switch to the direct seller URL with `?direct=1`
    // — useful if the Next.js rewrite buffers SSE on a given setup.
    if (window.location.search.includes("direct=1")) {
      const direct = process.env.NEXT_PUBLIC_SELLER_URL ?? "http://localhost:3011";
      setStreamUrl(`${direct}/api/quote/stream`);
    }
  }, []);

  return (
    <div className="app">
      <div className="header">
        <div className="brand">
          <h1>🛍️ StyleAgent</h1>
          <small>Flock.io × Virtuals ACP × x402 × Base Sepolia</small>
        </div>
        <div className="right">
          <span className="badge blue">cluster:commerce</span>
          <WalletBadge />
        </div>
      </div>

      <ChatPanel busy={chatBusy} onSubmit={handleSubmit} messages={messages} />

      <div className="middle">
        <div className="quotes">
          <div className="quotes-head">
            <h2>Seller quotes</h2>
            <div>{intentSummary}</div>
          </div>
          <div className="quotes-body">
            {quotes.length === 0 ? (
              <div className="empty">
                Quotes from seller agents show up here after you send a shopping request.
              </div>
            ) : (
              quotes.map((q) => (
                <QuoteCard
                  key={q.quote_id}
                  q={q}
                  onBuy={handleBuy}
                  disabled={payingId !== null && payingId !== q.quote_id}
                  buyState={buyStateFor(q.quote_id)}
                />
              ))
            )}
          </div>
        </div>
        <NegotiationLog lines={log} />
      </div>

      <ShopifyAdminPanel
        streamUrl={streamUrl}
        onViewEmail={(orderId) =>
          setEmailSrc(`/api/seller/order/${orderId}/email`)
        }
      />

      <PaymentModal
        open={paymentOpen}
        trace={paymentTrace}
        onClose={() => setPaymentOpen(false)}
        onViewEmail={
          paymentTrace.order_created
            ? () => setEmailSrc(`/api/seller/order/${paymentTrace.order_created!.order_id}/email`)
            : undefined
        }
      />
      <EmailDrawer open={Boolean(emailSrc)} src={emailSrc} onClose={() => setEmailSrc(null)} />
    </div>
  );
}
