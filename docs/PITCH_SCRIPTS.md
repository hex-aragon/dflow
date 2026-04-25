# 🎙 Pitch Scripts — 8 minutes, bilingual

> 10 슬라이드 · **EN script + KO 스크립트 병기**.
> 시간: **460초 (7m 40s)** — 8분 한도 안에 40초 buffer.
> 청중에 따라 EN/KO 한 트랙만 사용하거나, 슬라이드별로 토글 가능.
>
> 데크에서 `N` 키 = 발표자 노트 토글, `L` 키 = 언어 토글.
> 데크에서 `D` 키 = 라이브 데모 iframe, `V` 키 = 사전녹화 영상 fallback.

| # | Slide | Time | Cumulative |
|---|---|---|---|
| 1 | Hero | 20s | 0:20 |
| 2 | Problem | 50s | 1:10 |
| 3 | Solution overview | 40s | 1:50 |
| 4 | Architecture | 50s | 2:40 |
| 5 | Message protocol | 40s | 3:20 |
| 6 | **DEMO** (live or recorded) | **120s** | 5:20 |
| 7 | Tech stack | 50s | 6:10 |
| 8 | Market | 40s | 6:50 |
| 9 | Roadmap | 30s | 7:20 |
| 10 | Close | 20s | 7:40 |

---

## Slide 1 · Hero (20s)

**Title** — *"StyleAgent. Your AI shopper — with its own wallet."*

### 🇺🇸 EN
> StyleAgent — an on-chain AI shopper. Type one sentence. Three seller agents bid in parallel. The agent pays with USDC on Base. A real Shopify order ships. All in under thirty seconds. Let me show you why that matters.

### 🇰🇷 KO
> StyleAgent — 자체 지갑을 가진 온체인 AI 쇼퍼입니다. 한 문장만 입력하면, 셀러 에이전트 셋이 병렬로 견적을 제시하고, 우리 에이전트가 Base 위에서 USDC로 결제하고, 실제 Shopify 주문이 발송됩니다. 30초 안에. 왜 이게 중요한지 보여드리겠습니다.

---

## Slide 2 · Problem (50s)

**Title** — *"Dongdaemun is $18B. Cross-border buyers feel three centimeters of it."*

### 🇺🇸 EN
> Dongdaemun in Seoul is an eighteen-billion-dollar wholesale fashion district. Fifty thousand SKUs. Two hundred percent style turnover per month. Yet a buyer in LA, Tokyo, or Paris can barely access any of it.
>
> Three walls block them. Language — every listing is in Korean. Payment — credit cards charge three percent and block half of cross-border charges. Curation — fifty thousand SKUs, no algorithm.
>
> Today's solution is a buyer staying up at midnight with Safari, Papago, and PayPal. We replace all three walls with one agent.

### 🇰🇷 KO
> 동대문은 연 매출 18조 원의 글로벌 패션 도매 허브입니다. SKU 5만 개, 한 달에 스타일이 200% 회전합니다. 그런데 LA·도쿄·파리의 구매자는 그 중 3 cm도 만지지 못해요.
>
> 벽이 셋입니다. 언어 — 상품 설명이 전부 한국어. 결제 — 카드 수수료 3%에 국경 차단까지. 큐레이션 — 5만 개 중 알고리즘이 없죠.
>
> 지금까지의 해법은 새벽에 Safari + Papago + PayPal로 밤새는 거였습니다. 우리는 그 셋을 에이전트 하나로 대체합니다.

---

## Slide 3 · Solution overview (40s)

**Title** — *"One sentence → on-chain payment → real shipment."*

### 🇺🇸 EN
> Here's the full path. The user types a single sentence — Korean or English. Flock parses it into a typed Intent. The buyer agent broadcasts an RFQ to three seller agents over an ACP-compatible envelope. They quote in parallel. The agent re-ranks, negotiates with each seller, and re-ranks again. The user clicks Buy. The seller responds HTTP four-oh-two. The buyer signs a USDC transfer through Coinbase AgentKit on Base Sepolia. Block confirms. The seller's Shopify creates a real order. Total time — about six seconds.

### 🇰🇷 KO
> 전체 흐름입니다. 사용자는 한국어든 영어든 한 문장만 입력. Flock이 이걸 typed Intent로 파싱합니다. Buyer agent가 ACP 호환 envelope으로 셀러 셋에게 RFQ를 동시에 뿌리고, 셋이 병렬로 견적을 보냅니다. 에이전트가 점수를 매기고, 셀러마다 협상을 걸고, 다시 점수를 매깁니다. 사용자가 Buy 클릭. 셀러는 HTTP 402로 응답. Buyer는 Coinbase AgentKit으로 Base Sepolia에서 USDC 트랜스퍼에 서명. 블록 확정. 셀러의 Shopify에서 진짜 주문이 생성됩니다. 총 6초.

---

## Slide 4 · Architecture (50s)

**Title** — *"Three processes. One protocol per edge."*

### 🇺🇸 EN
> Three Next.js processes. The web app on port three thousand — the dashboard a judge sees. The buyer agent on three thousand one — runs intent parsing, scoring, x402 settlement, and the AgentKit wallet. The seller agent on three thousand eleven — quotes, negotiates, gates orders behind x402, and emits the Shopify cascade.
>
> They share a single shared package — Zod schemas, the LLM client, the wallet abstraction, x402 helpers, ACP envelope, the reputation client, and the Shopify integration. Every edge is a protocol message — never an unstructured fetch.

### 🇰🇷 KO
> Next.js 프로세스 셋입니다. 포트 3000 — 심사위원이 보는 대시보드. 포트 3001 — buyer 에이전트, intent parsing부터 점수·x402 결제·AgentKit 지갑까지. 포트 3011 — seller 에이전트, 견적·협상·x402 게이트·Shopify 폭포수.
>
> 공통 shared 패키지 하나가 Zod 스키마, LLM 클라이언트, 지갑 추상, x402 헬퍼, ACP envelope, reputation 클라이언트, Shopify 통합을 다 담고 있어요. 모든 엣지가 프로토콜 메시지 — 비정형 fetch는 어디에도 없습니다.

---

## Slide 5 · Message protocol (40s)

**Title** — *"Every AI step is a protocol message."*

### 🇺🇸 EN
> Every interaction is a typed message. Intent — Zod-validated. RFQ — broadcast to three sellers. QUOTE or NO_MATCH back. Then x402 takes over for settlement. POST slash api slash order with no payment headers returns four-oh-two with x-payment-amount, recipient, nonce, asset, and network. The buyer agent reads the challenge, signs the transfer through AgentKit, retries with x-payment-tx. Same HTTP, same retry semantics — just settlement instead of plain auth.

### 🇰🇷 KO
> 모든 상호작용이 typed 메시지입니다. Intent — Zod 검증. RFQ — 셀러 셋에 동시 전송. QUOTE 또는 NO_MATCH 응답. 그 다음 x402가 결제를 받습니다. POST `/api/order`에 결제 헤더 없이 요청하면 셀러는 402와 함께 `x-payment-amount`, `recipient`, `nonce`, `asset`, `network` 헤더를 돌려줍니다. Buyer는 challenge를 읽고 AgentKit으로 서명, `x-payment-tx` 헤더 붙여 재요청. HTTP 그대로, 재시도 시맨틱 그대로 — 인증 대신 결제일 뿐.

---

## Slide 6 · DEMO (120s) ⭐

**Title** — *"Watch the moment payment confirms."*

> 데크에서 `D` 키 누르면 라이브 iframe (`http://localhost:3000`) 열림.
> `V` 키 누르면 사전녹화 영상 fallback. `Esc` 닫기.
>
> 라이브 데모 권장 입력: **`파란 반팔 셔츠 50달러 이하 M 미국 일본 프랑스 다 비교해줘`** (Scenario H — 크로스보더)

### 🇺🇸 EN (live narration over 120s)
> *(Open the dashboard, sweep across once — left to right)*
> Quick orientation. **Left** — the user chats with the buyer agent. **Center top** — seller quote cards. The buyer picks one here. **Center bottom** — the agent-to-agent message log: discovery, RFQ, quote, negotiation, settlement. **Right** — the seller's Shopify Admin: this is exactly what the human seller sees in their inbox after a payment lands.
>
> *(Click preset 1 — cross-border)*
> I type a Korean sentence — "blue short-sleeve shirt under fifty dollars, size M, compare US, Japan, France." Three sellers respond in real time — Brooklyn US, Harajuku Japan, Le Marais France. Each with their own customs rate, shipping cost, and persona.
>
> *(Point at Quote cards as they land)*
> Look at the landed-cost label on each card — eight percent US duty, five percent Japan, ten percent France. The agent computed the all-in cost, not just the sticker price.
>
> *(Negotiation rounds animate)*
> Now the buyer agent negotiates with each seller in parallel. Flock generates the haggle text, the seller runs a counter-offer through Flock — and you see the rankings shift in real time.
>
> *(best_route paragraph appears)*
> Flock then picks the best cross-border route in one paragraph — a single LLM call that compares all three on price, speed, and customs.
>
> *(Click Buy on recommended card)*
> I click Buy. Seller responds with HTTP four-oh-two. AgentKit signs a USDC transfer on Base Sepolia. Block confirms.
>
> *(Shopify badge lights up)*
> The seller's Shopify Admin lights up — order created, confirmation email sent, inventory decremented, Korean Post EMS label printed, status flips to In Transit.
>
> *(Click BaseScan link)*
> Real chain. Real Shopify Admin API call. Real tracking number. The seller never saw a wallet.

### 🇰🇷 KO (라이브 내레이션, 120s)
> *(대시보드 열고 좌→우로 한 번 훑기)*
> 화면 빠르게 안내드립니다. **왼쪽** — 사용자가 구매 에이전트에게 일을 시키는 채팅창. **중앙 위** — 셀러 견적 카드, 사용자가 여기서 하나 고릅니다. **중앙 아래** — 에이전트끼리 주고받는 메시지 로그: 디스커버리, RFQ, 견적, 협상, 결제까지 한 줄씩. **오른쪽** — 셀러의 Shopify Admin, 결제가 떨어지면 진짜 셀러가 받아보는 화면 그대로입니다.
>
> *(프리셋 1번 클릭 — 크로스보더)*
> 한국어로 입력합니다 — "파란 반팔 셔츠 50달러 이하 M, 미국·일본·프랑스 다 비교해줘." 셀러 셋이 실시간 응답 — 브루클린 US, 하라주쿠 JP, 르 마레 FR. 통관율, 배송비, 퍼소나가 다 다릅니다.
>
> *(Quote 카드 가리키기)*
> 카드마다 landed cost 라벨 보세요 — 미국 8%, 일본 5%, 프랑스 10% 관세. 에이전트가 sticker price가 아니라 **다 더한 비용**을 계산했어요.
>
> *(협상 라운드 진행)*
> 이제 buyer 에이전트가 셋 모두와 병렬 협상. Flock이 흥정 메시지를 만들고, 셀러도 Flock으로 카운터 — 실시간으로 ranking이 바뀝니다.
>
> *(best_route 단락 등장)*
> Flock이 가격·배송·관세를 종합해 한 단락으로 최적 루트를 추천 — LLM 호출 한 번으로 셋 전체를 비교.
>
> *(추천 카드 Buy 클릭)*
> Buy 클릭. 셀러는 HTTP 402. AgentKit이 Base Sepolia에서 USDC 트랜스퍼에 서명. 블록 확정.
>
> *(Shopify 뱃지 점등)*
> 셀러의 Shopify Admin 점등 — order created, 확인 이메일 발송, 재고 -1, Korea Post EMS 운송장, 상태 In Transit.
>
> *(BaseScan 링크 클릭)*
> 진짜 체인. 진짜 Shopify Admin API 호출. 진짜 운송장 번호. 셀러는 지갑을 한 번도 못 봤습니다.

---

## Slide 7 · Tech stack (50s)

**Title** — *"Seven stacks, joined end-to-end."*

### 🇺🇸 EN
> Seven stacks, all wired end-to-end. Flock for the LLM — seven to ten calls per order. ACP-compatible envelope on every buyer-seller message — schema-ready for Sandbox the moment our creds clear. x402 for settlement. Coinbase AgentKit signs every transfer. CDP Faucet keeps the stage wallet topped up. An ERC-8004-style Reputation Registry — our own contract — records every interaction on Base Sepolia. And Shopify Admin API — when env keys are set, real draft orders, real invoice emails. When not, a faithful mock cascade. The contract for the rest of the system is identical.

### 🇰🇷 KO
> 스택 일곱 개, 전부 엔드투엔드로 연결됩니다. Flock — 한 주문당 7~10 호출. 모든 buyer-seller 메시지가 ACP 호환 envelope 헤더로 라벨링 — Sandbox 인증 떨어지면 즉시 SDK path가 열립니다. x402 결제. Coinbase AgentKit이 모든 송금 서명. CDP Faucet이 무대 지갑 충전. ERC-8004 형태의 Reputation Registry — 우리가 직접 배포한 컨트랙트 — 가 모든 상호작용을 Base Sepolia에 기록. Shopify Admin API — env 키 있으면 진짜 draft order에 진짜 인보이스 메일, 없으면 mock 폭포수. 시스템 나머지 인터페이스는 동일합니다.

---

## Slide 8 · Market (40s)

**Title** — *"Cross-border fashion is ready to be agentic."*

### 🇺🇸 EN
> Why now. Eighteen billion dollar Dongdaemun wholesale market. Three-point-three trillion dollar global apparel market — twenty-three percent cross-border. And USDC transfer on Base costs one ten-thousandth of a dollar.
>
> Stablecoin rails plus agent wallets plus open A2A protocols — for the first time, a shopper in LA can pay a Dongdaemun micro-vendor directly, with no middle layer, in under a second. Nothing else stitches these four together yet. We did.

### 🇰🇷 KO
> 왜 지금인가. 18조 원 동대문 도매 시장. 3.3조 달러 글로벌 어패럴 시장의 23%가 크로스보더. Base에서 USDC 송금 비용은 0.0001달러.
>
> 스테이블코인 레일 + 에이전트 지갑 + 오픈 A2A 프로토콜 — 사상 처음으로 LA 구매자가 동대문 마이크로 벤더에게 중간 단계 없이 1초 안에 직접 결제 가능합니다. 아직 이 넷을 한꺼번에 묶은 사람이 없어요. 우리가 했습니다.

---

## Slide 9 · Roadmap (30s)

**Title** — *"Today's transaction is week one. Here's the rest."*

### 🇺🇸 EN
> Roadmap. Week two — register on Virtuals ACP Sandbox once approved, ship a Farcaster Frame, build a swipe-based taste model. Month two — onboard ten Korean micro-vendors with real Shopify keys. Quarter two — cross-cluster agents bidding across commerce, logistics, and curation simultaneously. Mainnet USDC. KYC-less remittance corridor.

### 🇰🇷 KO
> 로드맵. 2주 — Virtuals ACP Sandbox 등록 승인 받자마자 가입, Farcaster Frame 출시, swipe 기반 취향 모델. 2개월 — 한국 마이크로 벤더 10곳에 진짜 Shopify 키로 온보딩. 2분기 — commerce·logistics·curation 클러스터를 동시에 입찰하는 cross-cluster 에이전트. 메인넷 USDC. KYC 없는 송금 코리더.

---

## Slide 10 · Close (20s)

**Title** — *"Your next purchase — your agent's first job."*

### 🇺🇸 EN
> GitHub link in the deck. Recorded demo on Loom. Sample BaseScan transaction in the sample-tx panel. Built across the hackathon weekend on Base, Flock, Virtuals, x402, AgentKit, and Shopify Admin API. Your next purchase — your agent's first job. Thank you.

### 🇰🇷 KO
> GitHub 링크는 데크에 있습니다. 녹화 데모 Loom 링크, 샘플 BaseScan 트랜잭션도 슬라이드에. Base · Flock · Virtuals · x402 · AgentKit · Shopify Admin API로 해커톤 주말에 만들었습니다. 다음 구매는 — 당신 에이전트의 첫 업무가 됩니다. 감사합니다.

---

## 발표자 운영 팁

### 시간 관리
- 슬라이드 6 (데모) 가 **유일한 호흡 회복 구간**. 라이브 데모가 너무 빠르게 끝나면 멘트로 시간을 채우고, 너무 느리면 BaseScan 클릭은 생략.
- 슬라이드 1·10은 **각 20초** — 더 길어지면 데모 시간이 부족해짐.

### 라이브 vs 녹화 결정 매트릭스
| 상황 | 권장 | 이유 |
|---|---|---|
| 와이파이 안정 + Flock 응답 빠름 + 잔액 충분 | **라이브 (`D`)** | 진짜 임팩트 |
| 회의장 와이파이 의심 또는 리허설 NG 잦음 | **녹화 (`V`)** | 안전 우선 |
| 데모 도중 라이브 멈춤 | `Esc` → `V` | 전환 자연스럽게 |

### 청중 매칭 (EN/KO 토글)
- 한국어 심사 우세 → 슬라이드별 KO 스크립트만 사용
- 영어 심사 우세 → EN만
- 혼합 → 슬라이드 1 EN, 슬라이드 2 KO, 그 후 EN로 통일 (가장 실용)
