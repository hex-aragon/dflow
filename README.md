# StyleAgent — Your AI Shopper with a Wallet

> Base Korea AI Agent Hackathon #1 · DFlow team · 2026-04-25

An on-chain AI personal shopper that **owns a USDC wallet on Base**, discovers seller agents via Virtuals ACP, negotiates in parallel, and settles with x402 — triggering a real-looking Shopify order the moment the transaction confirms.

```
User  ─▶ "minimal office shirt under $40, size M"  ─▶ Buyer Agent
                                                        │
                                                        ▼  Flock.io qwen3 ① Intent parse
                                                        ▼  Flock.io qwen3 ② Seller PR pitches
                                                        ▼  ACP-envelope over HTTP (cluster:commerce)
                              ┌────────────┬──────────┴──────────┬────────────┐
                              ▼            ▼                     ▼            ▼
                       🇺🇸 Brooklyn    🇯🇵 Harajuku           🇫🇷 Le Marais  (parallel RFQ)
                          aggressive    warm                  luxury
                          duty 8%       duty 5%               duty 10%
                              │            │                     │
                              └──── QUOTE ◀──────────────────────┘  + landed cost
                                          │                          (item + ship + customs)
                                          ▼  Flock.io qwen3 ③ "Why this match" (per quote)
                                          ▼  scoring.ts (initial rank)
                                          ▼  Flock.io qwen3 ④ Buyer haggle message (per seller)
                                          ▼  ACP NEGOTIATE → seller /api/negotiate
                                          ▼  Flock.io qwen3 ⑤ Seller counter offer (persona-aware)
                                          ▼  scoring.ts (post-negotiation re-rank)
                                          ▼  Flock.io qwen3 ⑥ 🌐 Best cross-border route pick
                                          │
                                     [ user picks Buy ]
                                          │
                                          ▼  ACP ORDER → seller /api/order
                                          ◀  HTTP 402 + x402 challenge
                                          ▼  AgentKit/ViemWalletProvider — USDC transfer (Base Sepolia)
                                          ▼  receipt → seller verifies tx → Shopify cascade
                                          ▼  ERC-8004 ReputationRegistry.recordInteraction(seller, amt, txHash)
                                          ▼  Flock.io qwen3 ⑦ Style brief (3 bullet outfit ideas)
                                          ▼  BaseScan tx + reputation badge update
```

## Quick start (hackathon day)

```bash
cp .env.example .env
# Fill in FLOCK_API_KEY (required). CDP keys optional — DEMO_MODE=1 works without them.

pnpm install
pnpm dev
# → web:    http://localhost:3000
# → buyer:  http://localhost:3001
# → seller: http://localhost:3011
```

Open http://localhost:3000 and type `"미니멀 오피스 셔츠 40달러 이하 M"`.

## Tech stack

| Layer | Choice | Used where |
|---|---|---|
| LLM | **Flock.io** `qwen3-30b-a3b-instruct-2507` | intent parse · seller PR · match explanation · **buyer haggle** · **seller counter offer** · 🌐 **best cross-border route** · post-purchase style brief — **7~10 calls / order** |
| Wallet | **Coinbase AgentKit** `ViemWalletProvider` (`0.10.4`) | Every USDC transfer goes through `agentkit.sendTransaction` (visible at `GET /api/wallet → provider`) |
| Faucet | **Coinbase CDP** `cdp.evm.requestFaucet` | One-click 🚰 button on the wallet badge — 1 USDC / claim, 10 / 24h |
| A2A | **Virtuals ACP**-compatible envelope over HTTP (`x-acp-message-id`, `sender`, `receiver`, `type`, `conversation-id`) | Every buyer↔seller message is ACP-labelled; SDK path lights up automatically once Sandbox creds are set |
| Settlement | **x402** on Base Sepolia USDC | Seller `/api/order` returns `402 + x-payment-* headers`; buyer signs + retries with `x-payment-tx` |
| Reputation | **ERC-8004**-style `ReputationRegistry` (own contract — Reputation registry only, no Identity registry) | `0x6e5C5c2A712f7031d72b566e83B39b1e790b50Dc` — `recordInteraction()` after every payment |
| Commerce | **Shopify Admin API** (Dev Dashboard `client_credentials`) | When `SHOPIFY_*` env is set: real `draft_orders → complete → send_invoice` waterfall. Otherwise faithful in-memory mock. |
| UI | Next.js 14 App Router · SSE | All agent events streamed live (intent → quotes → match → negotiation → 🌐 best route → payment → reputation → brief) |

## Repo layout

```
dflow/
├── apps/
│   ├── web/              # Main demo UI (port 3000)
│   ├── buyer-agent/      # Buyer logic + payments (port 3001)
│   └── seller-agent/     # RFQ responder + order intake (port 3011)
├── packages/
│   └── shared/           # types · llm · acp · settlement · shopify-mock
└── docs/
    ├── DEMO_SCRIPT.md    # 90-second pitch, read aloud
    ├── ARCHITECTURE.md   # deeper dive for judges
    └── PITCH_DECK.html   # 10-slide standalone deck
```

## Demo resilience

Every external dependency has a fallback so a single keynote slot can never brick the demo.

- **No Flock key?** Buyer agent falls back to rule-based intent parsing; cross-border `best_route` falls back to deterministic-cheapest one-liner.
- **No CDP key?** `DEMO_MODE=1` generates a cosmetically valid tx hash and a BaseScan URL of the right shape so the UI still shines.
- **No ACP sandbox creds?** Buyer agent auto-uses the HTTP seller registry. Every message still carries ACP envelope headers — schema-compatible.
- **No Shopify keys?** Mock cascade runs (`order:created → email:sent → inventory:decremented → label:created → in_transit`). UI shows a `MOCK` badge instead of `SHOPIFY LIVE`.
- **One seller times out?** Cross-border best-route still works with two responses; UI surfaces the missing leg as `NO_MATCH`.

See `docs/ARCHITECTURE.md` for the full fallback matrix.

## Live sample transactions

- Sample USDC payment: https://sepolia.basescan.org/tx/0xff92fcbf3c2dcb4d7317df7e473f4c888a801a2de7a55398f3974adb783c21c2
- ReputationRegistry contract: https://sepolia.basescan.org/address/0x6e5C5c2A712f7031d72b566e83B39b1e790b50Dc
- Sample reputation tx: https://sepolia.basescan.org/tx/0x7c1308a051b537a7620a1dcf26d3ef81250a511966d5552f7269d4da3e695c74

## More docs

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — full system architecture
- [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md) — 90-second compact pitch
- [`docs/PITCH_SCRIPTS.md`](docs/PITCH_SCRIPTS.md) — **8-minute bilingual** speaker scripts (EN + KO, per slide)
- [`docs/DEMO_SCENARIOS.md`](docs/DEMO_SCENARIOS.md) — 8 extended demo flows (negotiation · trust · faucet · multilingual · category · underdog · 🌐 cross-border)
- [`docs/RECORDING_AND_TEST_GUIDE.md`](docs/RECORDING_AND_TEST_GUIDE.md) — recording shot list + dry-run checklist
- [`docs/TEST_GUIDE.md`](docs/TEST_GUIDE.md) — hands-on testing walkthrough with 3 record-ready takes
- [`docs/SHOPIFY_INTEGRATION.md`](docs/SHOPIFY_INTEGRATION.md) — Shopify Admin API setup guide
- [`docs/PITCH_DECK.html`](docs/PITCH_DECK.html) — 10-slide standalone deck (English) with embedded demo + speaker notes

## Team

- DFlow

## License

MIT — see `LICENSE`.
