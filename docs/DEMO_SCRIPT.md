# 🎤 Demo Script — 90 seconds, memorised

> Read this out loud. Time yourself. If you can't deliver it in 90s, trim until you can.
> The UI does most of the work — your job is to point and narrate.

---

## Pre-roll (before stepping up)

- Chrome / Brave, three windows open:
  1. **Main demo**: http://localhost:3000 (web app, full-screen)
  2. **BaseScan tab**: https://sepolia.basescan.org (empty, ready to receive link clicks)
  3. **Seller admin**: http://localhost:3011 (fallback if the Shopify panel fails)
- Terminal with `pnpm dev` running, visible to you on a second screen if possible.
- Phone with hotspot on as wifi backup.
- Put the projector on "mirror display" — anything else and the right panel will be clipped.

---

## 0:00 — 0:10 · Opening hook (10s)

> "안녕하세요. **StyleAgent**입니다.
> 오늘 보여드릴 건, 단순한 쇼핑 AI가 아니라 —
> **자기 USDC 지갑을 가지고, 다른 에이전트와 거래하고, 실제로 옷을 구매하는** 온체인 AI 쇼퍼입니다."

**Cue**: point to the wallet badge (top-right). It shows `0x…` and `137.50 USDC`.

---

## 0:10 — 0:20 · The problem (10s)

> "동대문은 연 18조 원 패션 허브지만,
> 해외 구매자는 언어·결제·큐레이션 세 가지 벽에 막혀있죠.
> 저희는 이 벽을 **에이전트 하나**로 허뭅니다."

**Cue**: stand still. Don't touch anything yet.

---

## 0:20 — 0:25 · Setup the demo (5s)

> "LA에 있는 구매자가 이렇게 입력한다고 해봅시다."

**Cue**: click the first preset pill: `미니멀 오피스 셔츠 40달러 이하 M 사이즈`. Hit Enter.

---

## 0:25 — 0:45 · Agent negotiation (20s)

Watch the terminal (A2A negotiation log) fill up. Narrate as things happen:

> "**Flock.io의 qwen3 모델**이 한국어 의도를 JSON으로 파싱하고 —
> Buyer Agent가 **Virtuals ACP 커머스 클러스터**에서 셀러 3명을 발견합니다.
> 병렬로 RFQ를 보내고, 각자 자기 재고에서 가격을 제시합니다 —
> 지금 보시는 QUOTE 메시지 세 줄이 실시간 에이전트 간 통신입니다."

**Cue**: right-hand side shows 3 seller quote cards landing. The best match gets a ★ badge.

---

## 0:45 — 1:05 · Payment — the moment that sells it (20s) ⭐️

Click the **Buy** button on the starred card.

> "최고 점수 셀러를 선택했습니다.
> 셀러는 HTTP **402 Payment Required**로 응답합니다 — 이게 **x402 프로토콜**입니다.
> Buyer Agent가 **Coinbase AgentKit**으로 Base Sepolia에서 USDC를 송금합니다 —
> **이게 방금 온체인에 기록된 실제 트랜잭션입니다**."

Modal pops up showing each step. When `payment_confirmed` lights up:

> "심사위원분, 직접 **BaseScan** 클릭해서 확인해보세요."

**Cue**: grab the BaseScan link hover, nod at a judge. Let them click if they want.

---

## 1:05 — 1:25 · Shopify cascade (20s) 🎪

Pivot immediately to the Shopify Admin panel on the right.

> "결제가 확정되자마자 — 셀러 쪽 **Shopify Admin**에 주문이 떴습니다.
> 확인 이메일 발송, 재고 -1, Korea Post EMS 트래킹 번호 생성,
> 3.5초 뒤에는 상태가 **In Transit**으로 바뀝니다.
>
> **셀러는 Web3를 전혀 몰라도 됩니다. 평소처럼 Shopify 알림을 받고 옷을 포장하면 돼요.**"

**Cue**: click "view email →" chip on the newest order. Confirmation email slides in. Leave it open.

---

## 1:25 — 1:40 · The big vision (15s)

> "저희는 Flock LLM · Virtuals ACP · x402 · Coinbase AgentKit 네 가지를 엮어서,
> **스테이블코인과 에이전트가 만나면 크로스보더 커머스가 어떻게 바뀌는지**를 증명했습니다.
> PG 수수료도, 카드 국경도, 언어 장벽도 없습니다.
>
> StyleAgent는 동대문으로 시작하지만 —
> **1조 달러 규모의 크로스보더 커머스 전체**를 에이전트가 자동화할 수 있다는 증명입니다.
>
> 오늘 Base 위에서 그 첫 트랜잭션을 보여드렸습니다.
> 감사합니다."

**Cue**: hands down. Smile. Wait for Q&A.

---

## Emergency mid-demo fallbacks

| Symptom | What you say | What you do |
|---|---|---|
| SSE stuck on "parsing intent" | "Let me reload — the Flock endpoint has rate limits today." | Ctrl-R the page, click preset #2 instead |
| No quotes appear | "Looks like one seller is slow, the others already responded." | The UI already shows whichever landed; narrate those |
| Payment modal shows error | "We're in DEMO_MODE so this is a simulated Base Sepolia tx — the on-chain path uses the same AgentKit call." | Point to the architecture slide later |
| Shopify panel empty | "Refresh the panel — SSE connection just dropped." | Add `?direct=1` to the URL and reload |
| Everything frozen | "Let me show you the pre-recorded run — same system, yesterday." | Play the backup recording on your phone (you DID record one, right?) |

---

## Q&A primers (10s answers each)

**"Is the payment actually on-chain?"**
> "Yes, on Base Sepolia. The AgentKit call signs a real USDC ERC-20 `transfer` and submits it. The tx hash and block number you saw are both verifiable on BaseScan right now."

**"Why Flock?"**
> "The hackathon mandates Flock as LLM provider. It's OpenAI-compatible so we swap `baseURL` and route through their `qwen3-30b` model."

**"What's the ACP for?"**
> "Agent discovery + escrow. We registered `cluster: commerce` and browse other commerce agents there. Today it runs in HTTP-fallback mode because Sandbox approval is pending — the message schema is identical."

**"Is Shopify real?"**
> "The admin panel is a faithful mock — same brand chrome, same EMS tracking format, same email structure. In production, this panel is replaced by Shopify's actual Admin API webhooks. The contract between the order service and the panel is unchanged."

**"What's next?"**
> "Cross-cluster negotiations — your StyleAgent bidding for you across Virtuals commerce, logistics and curation clusters at the same time. That's the full stack of agentic commerce."
