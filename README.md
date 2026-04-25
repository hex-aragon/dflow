# StyleAgent — Your AI Shopper with a Wallet

> Base Korea AI Agent Hackathon #1 · DFlow team · 2026-04-25

An on-chain AI personal shopper that **owns a USDC wallet on Base**, discovers seller agents via Virtuals ACP, negotiates in parallel, and settles with x402 — triggering a real-looking Shopify order the moment the transaction confirms.

```
You  ─▶ "minimal office shirt under $40, size M"  ─▶ Buyer Agent
                                                       │
                                                       ▼  Flock.io (qwen3-30b)
                                                     Intent JSON
                                                       │
                                                       ▼  Virtuals ACP (HTTP fallback)
                              ┌────────────┬──────────┴──────────┬────────────┐
                              ▼            ▼                     ▼            ▼
                           Seller A      Seller B              Seller C   (RFQ in parallel)
                              │            │                     │
                              └──── QUOTEs ┴─────────────────────┘
                                          │
                                          ▼  scoring.ts
                                     Ranked Quotes
                                          │
                                     [ user picks one ]
                                          │
                                          ▼  Coinbase AgentKit
                                     USDC transfer on Base Sepolia
                                          │
                                          ▼  tx confirmed
                                     BaseScan URL opens
                                          │
                                          ▼
                              Seller-side "Shopify Admin" waterfall:
                              order ▸ email ▸ inventory ▸ EMS label ▸ in-transit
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

| Layer | Choice | Why |
|---|---|---|
| LLM | **Flock.io** `qwen3-30b-a3b-instruct-2507` | Hackathon-mandated provider |
| Wallet | **Coinbase AgentKit** + CDP Smart Wallet | Agent-owned USDC on Base |
| A2A | **Virtuals ACP** (`@virtuals-protocol/acp-node`) → HTTP fallback | Sandbox-first, demo-safe |
| Settlement | **x402** on Base Sepolia USDC | HTTP-native M2M payments |
| UI | Next.js 14 App Router · Tailwind · SSE | Streaming everything |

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

- **No Flock key?** Buyer agent falls back to rule-based intent parsing.
- **No CDP key?** `DEMO_MODE=1` generates a cosmetically valid tx hash and a BaseScan URL of the right shape so the UI still shines.
- **No ACP sandbox?** Buyer agent auto-uses the HTTP seller registry. Every message still matches the ACP message schema.

See `docs/ARCHITECTURE.md` for the full fallback matrix.

## Live sample transaction

After your first real payment, replace this line:

```
https://sepolia.basescan.org/tx/<paste-your-hash>
```

## Team

- DFlow

## License

MIT — see `LICENSE`.
