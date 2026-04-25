# 🏗️ StyleAgent — Architecture

> Deep dive for judges who want the technical picture in five minutes.

---

## 1. Tenets

1. **Every "AI action" is a protocol message.** Intent → RFQ → QUOTE → 402 → tx → ORDER. No mystery cloud function.
2. **On-chain payment is the source of truth.** The Shopify cascade fires *only* after a valid Base Sepolia USDC `transfer` confirms. No tx, no order.
3. **Graceful degradation > heroic live demo.** Each external dependency (Flock · CDP · ACP Sandbox) has a deterministic fallback so the demo survives flaky wifi.

---

## 2. Components

```
┌───────────────────────┐       ┌────────────────────┐       ┌──────────────────────┐
│  apps/web  (:3000)    │ HTTP  │ buyer-agent (:3001)│ HTTP  │ seller-agent (:3011) │
│  Next.js + SSE client │◀──────┤ chat · accept      │◀──────┤ rfq · order · stream │
│  Shopify Admin panel  │   +   │ wallet · agents    │ + SSE │ instrumentation (ACP)│
└────────▲──────────────┘  SSE  └──────────▲─────────┘       └──────────▲───────────┘
         │ subscribes             │ proxies rewrites           │
         │                        ▼                            │
         └──────────────── shared package ◀────────────────────┘
                          (@styleagent/shared)
                      llm · types · scoring · settlement
                      wallet · shopify-mock · sse · acp
```

### `packages/shared`
The single source of truth for Zod schemas, LLM client, wallet abstraction, x402 helpers, and the Shopify mock.
- `types.ts` — Zod schemas for every message on the wire: `Intent`, `RFQ`, `Quote`, `QuoteResponse`, `OrderRequest`, `OrderReceipt`.
- `llm.ts` — Flock.io client (OpenAI-compatible). `parseIntent()` uses `response_format: json_object` with a strict system prompt; falls through to `ruleParseIntent()` if the API key is missing or the call errors.
- `wallet.ts` — `AgentWallet` interface. `getBuyerWallet()` returns either a live `CdpWalletProvider` or a `makeDemoWallet()` that generates cosmetically valid tx hashes. No throws, no keys required.
- `settlement.ts` — `executePayment()` + x402 helpers (`parse402Response`, `build402Headers`, `payAndRetry`).
- `shopify-mock.ts` — event-bus driven order pipeline. Emits `order:created → email:sent → inventory:decremented → shipping:label_created → order:in_transit` over ~3.5s. Globals survive Next.js HMR.
- `acp.ts` — Virtuals ACP adapter with automatic HTTP fallback. Never throws at import. Not used by the current chat route (which goes HTTP-direct for latency), but available when Sandbox is live.

### `apps/buyer-agent` (`:3001`)
Next.js Node-runtime API routes.

| Route | Input | Output |
|---|---|---|
| `POST /api/chat` | `{ message }` | SSE: `user_message · intent_parsed · sellers_found · job_initiated · quote_received · no_match_received · scoring_done · final` |
| `POST /api/accept` | `{ quote_id }` | SSE: `order_sent · x402_challenge · payment_initiated · payment_confirmed · order_created · final` |
| `GET  /api/wallet` | — | `{ address, network, usdc_balance, mode: "live" \| "demo" }` |
| `GET  /api/agents` | — | seller registry snapshot + adapter mode |

### `apps/seller-agent` (`:3011`)
Next.js Node-runtime. Identity is multiplexed via `x-seller-id` header so one process can answer as A, B or C.

| Route | Purpose |
|---|---|
| `POST /api/rfq` | Reply `{type: "QUOTE" \| "NO_MATCH"}` using `inventory.findBestMatch()` |
| `POST /api/order` | **x402-gated.** No `x-payment-tx` → `402 + challenge headers`. With tx → create Shopify order. |
| `GET  /api/order/[id]/email` | HTML confirmation email preview (for iframe.srcdoc or direct nav) |
| `GET  /api/quote/stream` | SSE feed of Shopify lifecycle events — the web UI subscribes here |

### `apps/web` (`:3000`)
Single-page dashboard, three columns:

- **left** — Chat panel (user text + agent replies + preset pills)
- **center top** — Quote cards (best match highlighted, Buy buttons)
- **center bottom** — A2A negotiation log (terminal styled)
- **right** — Shopify Admin panel (live SSE, order waterfall, email drawer)
- **header** — wallet badge with balance animation on each outgoing payment

Browser ↔ buyer/seller go through Next.js `rewrites` in `apps/web/next.config.mjs` so the page stays same-origin. Append `?direct=1` to the URL to bypass the rewrite and use the raw seller URL — useful if a specific network path buffers SSE.

---

## 3. Happy-path message flow

```
User types message
      │
      ▼
POST /api/chat (SSE)                         ← web → buyer
      │
      ▼ parseIntent  (Flock or rule fallback)
      ▼ RFQ + broadcast to 3 sellers           (A2A / HTTP with x-seller-id)
      ▼ each seller: POST /api/rfq → QUOTE   ← buyer ← seller × 3
      ▼ rankQuotes → scoring_done + final

User clicks Buy
      │
      ▼
POST /api/accept (SSE)                       ← web → buyer
      │
      ▼ POST /api/order (no tx)                ← buyer → seller
      ◀ 402 + challenge headers
      │
      ▼ executePayment(wallet, pay_to, amount) ← Base Sepolia USDC transfer
      ◀ tx confirmed (hash + block)
      │
      ▼ POST /api/order (with x-payment-tx)    ← buyer → seller
      ▼ createOrderAfterPayment → events fire   (shopify-mock event bus)
      ◀ receipt {order_id, ems_tracking, ETA}
      ▼ final

Web SSE subscription                         ← web ↔ seller /api/quote/stream
      ▼ order:created · email:sent · inventory:decremented · shipping:label_created · order:in_transit
```

---

## 4. Fallback matrix

| Dependency | Required? | If missing | Visible to judges |
|---|---|---|---|
| `FLOCK_API_KEY` | no | `ruleParseIntent()` kicks in | log reads `[Flock/qwen3]` either way; UI shows parsed intent |
| `CDP_*` | no | `DEMO_MODE=1` makes a demo wallet that simulates tx | badge shows `DEMO`; tx hash format still valid |
| `WHITELISTED_WALLET_PRIVATE_KEY` / `*_ENTITY_ID` | no | `ACP_DISABLE=1`; buyer uses HTTP directly | UI shows `adapter: http-fallback` in sellers_found event |
| `@coinbase/agentkit` npm package | no | dynamic import returns null → demo wallet | invisible |
| `@virtuals-protocol/acp-node` npm package | no | dynamic import returns null | invisible |

**Net effect**: `pnpm install` and `pnpm dev` run the full demo end-to-end with only a Flock key — and even that is optional.

---

## 5. What's real vs. theatre

| Piece | Real? | Notes |
|---|---|---|
| LLM intent parsing | **Real** if Flock key set | Otherwise a Korean/English rule parser returns a valid `Intent` |
| Agent-to-agent RFQ / QUOTE | **Real** | HTTP with x-seller-id multiplexing; every message is Zod-validated |
| Seller matching logic | **Real** | Deterministic SKU hashing per seller, tag/budget/size scoring |
| USDC transfer on Base Sepolia | **Real** when CDP keys set | Otherwise DEMO tx_hash; spec-valid shape |
| x402 protocol | **Real** | 402 response + challenge headers + retry with proof |
| Shopify order & Korea Post EMS tracking | **Mocked on purpose** | Faithful schema; the contract swap to real Shopify Admin API is 1 file |

---

## 6. What we'd build in week 2

- **Virtuals ACP live registration** — waiting on Sandbox approval as of hackathon day; once live, `chat/route.ts` picks up the ACP adapter path unchanged.
- **Real Shopify Admin API integration** — swap `shopify-mock.ts` for the real webhook receiver. Same `ShopifyOrder` shape.
- **Farcaster Frame** — one-tap "Buy with StyleAgent" Frame posted to /base channel.
- **Swipe training** — collect user preference signal between sessions, feed into `scoring.ts`.

---

## 7. File index

```
dflow/
├── apps/
│   ├── web/
│   │   ├── app/page.tsx                    # one-page dashboard
│   │   ├── components/
│   │   │   ├── ChatPanel.tsx
│   │   │   ├── QuoteCard.tsx
│   │   │   ├── NegotiationLog.tsx
│   │   │   ├── PaymentModal.tsx
│   │   │   ├── ShopifyAdminPanel.tsx
│   │   │   ├── EmailDrawer.tsx
│   │   │   └── WalletBadge.tsx
│   │   └── lib/sse.ts                      # POST+SSE helper
│   ├── buyer-agent/
│   │   ├── app/api/chat/route.ts           # the main SSE story
│   │   ├── app/api/accept/route.ts         # x402 dance + shopify trigger
│   │   ├── app/api/wallet/route.ts
│   │   ├── app/api/agents/route.ts
│   │   └── src/lib/{agents,quotes-store}.ts
│   └── seller-agent/
│       ├── app/api/rfq/route.ts
│       ├── app/api/order/route.ts          # x402-gated
│       ├── app/api/order/[id]/email/route.ts
│       ├── app/api/quote/stream/route.ts   # SSE event bus → wire
│       ├── src/lib/inventory.ts            # deterministic per-seller catalogue
│       └── instrumentation.ts              # ACP listener bootstrap
└── packages/shared/
    ├── src/{types,llm,acp,wallet,settlement,shopify-mock,scoring,sse,index}.ts
    └── data/products.json                  # 50 Dongdaemun SKUs
```
