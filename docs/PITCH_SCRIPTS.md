# 🎙 Pitch Scripts — bilingual (4-min main, 8-min extended)

> 두 가지 버전 모두 EN + KO 병기.
> **4분 (메인)** — ESL-friendly, 짧은 문장, 발음 어려운 단어 제거. 슬라이드 6장만 사용.
> **8분 (확장)** — 시간 더 주어진 경우. 슬라이드 10장.
>
> 데크에서 `N` 키 = 발표자 노트 토글, `L` 키 = 언어 토글.
> 데크에서 `D` 키 = 라이브 데모 iframe, `V` 키 = 사전녹화 영상 fallback.

---

# 🅰️ 4-MINUTE VERSION (메인 · ESL friendly)

**7 슬라이드 사용** — 발표 중 데크에서 순서: `1` → `2` → `3` → `4` → `5` → `6` → `0` (slide 10).
슬라이드 7, 8, 9 는 건너뜁니다.

## 시간 배분

| # | Slide | Time | Cumulative |
|---|---|---|---|
| 1 | Hero | 15s | 0:15 |
| 2 | Problem | 35s | 0:50 |
| 3 | Solution overview | 30s | 1:20 |
| 4 | Architecture | 25s | 1:45 |
| 5 | Message protocol | 25s | 2:10 |
| 6 | **DEMO** | **90s** | 3:40 |
| 10 | Close | 20s | 4:00 |

**Total: 240s = 정확히 4분.**

---

## (4-min) Slide 1 · Hero — 15s

### 🇺🇸 EN
> Hello. We are team DFlow. Meet StyleAgent — an AI shopper with its own wallet. It buys clothes for you on Base.

### 🇰🇷 KO
> 안녕하세요, 팀 DFlow입니다. 저희가 만든 StyleAgent를 소개합니다 — 자기 지갑을 가진 AI 쇼퍼. Base 위에서 여러분 대신 옷을 사줍니다.

---

## (4-min) Slide 2 · Problem — 35s

### 🇺🇸 EN
> Korea has a big fashion market. It is called Dongdaemun. Huge market. Many sellers. Many items.
>
> But people in the US, Japan, France can not buy easily. Three problems. One — Korean only. Two — credit cards block them. Three — too many items.
>
> We fix all three with one agent.

### 🇰🇷 KO
> 한국에 큰 패션 시장이 있어요 — 동대문. 거대한 시장. 셀러 많고 상품도 많아요.
>
> 그런데 미국·일본·프랑스 사람은 쉽게 사지 못해요. 문제 세 개. 하나 — 한국어만. 둘 — 카드가 막힘. 셋 — 상품이 너무 많음.
>
> 우리는 에이전트 하나로 셋 다 해결합니다.

---

## (4-min) Slide 3 · Solution overview — 30s

### 🇺🇸 EN
> Type one sentence. The agent reads it. It finds three sellers. They send prices. Our agent talks to each seller, and picks the best one. You click Buy. The agent pays in USDC on Base. A demo Shopify order is created. Six seconds.

### 🇰🇷 KO
> 한 문장 입력. 에이전트가 읽고 셀러 3명을 찾습니다. 견적이 옵니다. 우리 에이전트가 셀러 셋과 협상해서 가장 좋은 셀러 하나를 고릅니다. Buy 클릭. 에이전트가 Base에서 USDC로 결제. Shopify 데모 스토어에 주문이 생성됩니다. 6초.

---

## (4-min) Slide 4 · Architecture — 25s

### 🇺🇸 EN
> Three small servers. Left side — chat with the buyer agent. Center — seller quotes and the message log. Right side — the seller's Shopify. Every message is checked.

### 🇰🇷 KO
> 작은 서버 셋입니다. 왼쪽 — buyer 에이전트와 채팅. 중앙 — 셀러 견적과 메시지 로그. 오른쪽 — 셀러의 Shopify. 모든 메시지가 검증됩니다.

---

## (4-min) Slide 5 · Message protocol — 25s

### 🇺🇸 EN
> Every step is a small message. Like a phone call between agents. Buyer says "I want this." Seller says "Here is the price." Then the agents talk to each other. No bad data passes.

### 🇰🇷 KO
> 모든 단계가 작은 메시지입니다. 에이전트끼리 전화 통화 같은 거에요. Buyer가 "이거 사고 싶어." Seller가 "이 가격이야." 에이전트끼리 대화. 이상한 데이터는 통과 못 합니다.

---

## (4-min) Slide 6 · DEMO — 90s ⭐

> 데크에서 `D` 키 = 라이브 / `V` 키 = 사전 녹화 (`docs/base_hackathon.mp4` symlink, **150초 / 2분 30초**).
> `Esc` 닫기.
>
> ⚠️ **녹화 영상은 150초인데 발표 슬롯은 90초** — 발표자가 90초쯤 `Esc` 눌러 영상 닫고 slide 10으로 넘어가기. 또는 미리 90초로 자른 버전으로 교체:
> ```bash
> # 90초로 자르려면 (옵션):
> ffmpeg -i ../../base_hackathon.mp4 -t 90 -c copy ../../base_hackathon_90s.mp4
> rm docs/base_hackathon.mp4
> ln -sf ../../base_hackathon_90s.mp4 docs/base_hackathon.mp4
> ```
>
> 입력값 (라이브 모드): **`파란 반팔 셔츠 50달러 이하 M 미국 일본 프랑스 다 비교해줘`**

### 🇺🇸 EN (live narration over 90s)
> *(Sweep the screen left to right — 8s)*
> Quick map. Left — chat. Center top — seller cards. Center bottom — agent talk and payment log. Right — seller's Shopify, the real seller view.
>
> *(Click preset 1 — 5s)*
> I type Korean: "blue shirt under fifty dollars, M, compare US, Japan, France."
>
> *(Quote cards land — 12s)*
> Three sellers reply. US, Japan, France. Each one has a different shipping cost and tax. You can see the total cost on each card.
>
> *(Negotiation rounds — 18s)*
> Now my agent talks to each seller. It says "cheaper please." Sellers reply with new prices. The order changes.
>
> *(best_route paragraph — 7s)*
> The agent picks the best one. Japan wins.
>
> *(Click Buy → modal — 18s)*
> I click Buy. Seller asks for payment. AgentKit pays in USDC on Base. Block done.
>
> *(Right panel lights up — 15s)*
> Look right side. Shopify shows new order. Email sent. Stock minus one. Korea Post tracking number. Status — In Transit.
>
> *(Wrap — 7s)*
> Real Base testnet block. Demo Shopify, demo tracking — but the view is exactly what a real seller sees. The seller never touched a wallet.

### 🇰🇷 KO (라이브 내레이션, 90s)
> *(좌→우로 한 번 훑기 — 8s)*
> 화면 빠르게. 왼쪽 — 채팅. 중앙 위 — 셀러 카드. 중앙 아래 — 에이전트 대화·결제 로그. 오른쪽 — 셀러의 Shopify, 진짜 셀러가 보는 화면.
>
> *(프리셋 1 클릭 — 5s)*
> 한국어 입력 — "파란 셔츠 50달러 이하 M, 미국·일본·프랑스 비교."
>
> *(Quote 카드 등장 — 12s)*
> 셀러 3명 응답. 미국·일본·프랑스. 각자 배송비랑 관세 다름. 카드마다 총 비용이 보입니다.
>
> *(협상 라운드 — 18s)*
> 우리 에이전트가 각 셀러와 협상. "더 깎아주세요." 셀러들이 새 가격 응답. 순위 바뀝니다.
>
> *(best_route 단락 — 7s)*
> 에이전트가 베스트 하나를 추천. 일본이 이깁니다.
>
> *(Buy 클릭 → 모달 — 18s)*
> Buy 클릭. 셀러가 결제 요청. AgentKit이 Base에서 USDC로 결제. 블록 확정.
>
> *(오른쪽 패널 점등 — 15s)*
> 오른쪽 보세요. Shopify에 새 주문. 이메일 발송. 재고 -1. Korea Post 운송장 번호. 상태 In Transit.
>
> *(마무리 — 7s)*
> Base 테스트넷의 실제 블록. Shopify는 데모, 운송장도 데모 — 다만 셀러가 보는 화면은 평소 진짜 주문 받을 때 그대로. 셀러는 지갑 한 번도 안 만집니다.

---

## (4-min) Slide 10 · Close — 20s

### 🇺🇸 EN
> Done. GitHub link in the deck. Demo video too. Built on Base, Flock, Virtuals, x402, AgentKit, and Shopify. Your next purchase — your agent's first job. Thank you.

### 🇰🇷 KO
> 끝입니다. GitHub 링크는 데크에 있습니다. 데모 영상도 있어요. Base · Flock · Virtuals · x402 · AgentKit · Shopify로 만들었습니다. 다음 구매는 — 당신 에이전트의 첫 일이 됩니다. 감사합니다.

---

## ESL 발음 팁 (4분 버전 단어)

| 단어 | 발음 가이드 |
|---|---|
| Dongdaemun | "동대문" 그대로 (한국어 발음 OK) |
| AgentKit | "에이전트킷" |
| Shopify | "샤피파이" (sh-AH-pi-fai) |
| USDC | 글자 그대로 "유 에스 디 시" |
| Base | "베이스" |
| In Transit | "인 트랜짓" |
| tracking | "트래킹" |
| stock | "스탁" |
| sellers | "셀러스" (s 살리기) |
| compare | "컴페어" |

발음 막히면 그냥 한국어 발음 그대로 해도 됩니다. 청중은 단어 알아들으면 OK.

---

## 키 시퀀스 (4분 모드)

```
[발표 시작]  T 키 → 타이머 시작
[Slide 1]    1 키 (또는 그냥 active)
[Slide 2]    →  키
[Slide 3]    →  키
[Slide 4]    →  키
[Slide 5]    →  키
[Slide 6]    →  키
  └ 데모     D 키 (라이브) 또는 V 키 (녹화)
  └ 닫기     Esc 키
[Slide 10]   0 키 (slide 7,8,9 건너뜀)
[발표 끝]
```

---

# 🅱️ 8-MINUTE VERSION (확장 · 시간 더 주어진 경우)

> 청중에 따라 EN/KO 한 트랙만 사용하거나, 슬라이드별로 토글 가능.

## 시간 배분 (8분 풀 버전)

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
> StyleAgent — an on-chain AI shopper. Type one sentence. Three seller agents bid in parallel. The agent pays with USDC on Base. A demo Shopify order is created on a dev store. All in under thirty seconds. Let me show you why that matters.

### 🇰🇷 KO
> StyleAgent — 자체 지갑을 가진 온체인 AI 쇼퍼입니다. 한 문장만 입력하면, 셀러 에이전트 셋이 병렬로 견적을 제시하고, 우리 에이전트가 Base 위에서 USDC로 결제하고, 실제 Shopify 주문이 발송됩니다. 30초 안에. 왜 이게 중요한지 보여드리겠습니다.

---

## Slide 2 · Problem (50s)

**Title** — *"Dongdaemun is huge. Cross-border buyers feel almost none of it."*

### 🇺🇸 EN
> Dongdaemun in Seoul is one of the largest wholesale fashion hubs in Asia. Tens of thousands of items, styles changing fast every week. Yet a buyer in LA, Tokyo, or Paris can barely access any of it.
>
> Three walls block them. Language — every listing is in Korean. Payment — credit cards charge fees and block many cross-border charges. Curation — too many items, no good algorithm.
>
> Today's solution is a buyer staying up at midnight with Safari, Papago, and PayPal. We replace all three walls with one agent.

### 🇰🇷 KO
> 동대문은 아시아에서 손꼽히는 글로벌 패션 도매 허브입니다. 수만 개 상품, 매주 트렌드가 빠르게 바뀝니다. 그런데 LA·도쿄·파리의 구매자는 거의 접근하지 못해요.
>
> 벽이 셋입니다. 언어 — 상품 설명이 전부 한국어. 결제 — 카드 수수료에 국경 차단까지. 큐레이션 — 상품은 너무 많고 좋은 알고리즘은 없죠.
>
> 지금까지의 해법은 새벽에 Safari + Papago + PayPal로 밤새는 거였습니다. 우리는 그 셋을 에이전트 하나로 대체합니다.

---

## Slide 3 · Solution overview (40s)

**Title** — *"One sentence → on-chain payment → real shipment."*

### 🇺🇸 EN
> Here's the full path. The user types a single sentence — Korean or English. Flock parses it into a typed Intent. The buyer agent broadcasts an RFQ to three seller agents over an ACP-compatible envelope. They quote in parallel. The agent re-ranks, negotiates with each seller, and re-ranks again. The user clicks Buy. The seller responds HTTP four-oh-two. The buyer signs a USDC transfer through Coinbase AgentKit on Base Sepolia. Block confirms. The seller's Shopify dev store creates a draft order. Total time — about six seconds.

### 🇰🇷 KO
> 전체 흐름입니다. 사용자는 한국어든 영어든 한 문장만 입력. Flock이 이걸 typed Intent로 파싱합니다. Buyer agent가 ACP 호환 envelope으로 셀러 셋에게 RFQ를 동시에 뿌리고, 셋이 병렬로 견적을 보냅니다. 에이전트가 점수를 매기고, 셀러마다 협상을 걸고, 다시 점수를 매깁니다. 사용자가 Buy 클릭. 셀러는 HTTP 402로 응답. Buyer는 Coinbase AgentKit으로 Base Sepolia에서 USDC 트랜스퍼에 서명. 블록 확정. 셀러의 Shopify 데모 스토어에 draft order가 생성됩니다. 총 6초.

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
> Real Base testnet block. The Shopify call is a real Admin API call to our dev store — but it's a demo order. Demo tracking number too. What's exactly real is the seller's view: the same Shopify Admin a real seller sees when a customer buys.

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
> Base 테스트넷의 실제 블록. Shopify는 데모 dev 스토어에 진짜 Admin API를 호출한 거지만 어디까지나 데모 주문, 운송장 번호도 데모입니다. 진짜인 건 셀러의 화면 — 평소 실제 주문이 들어올 때 보는 Shopify Admin 그대로.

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
> Why now. Dongdaemun is a huge wholesale market. The global apparel market is even bigger, and a large share is already cross-border. And on Base, sending USDC costs almost nothing.
>
> Stablecoin rails plus agent wallets plus open A2A protocols — for the first time, a shopper in LA can pay a Dongdaemun micro-vendor directly, with no middle layer, in under a second. Nothing else stitches these together yet. We did.

### 🇰🇷 KO
> 왜 지금인가. 동대문은 거대한 도매 시장입니다. 글로벌 어패럴 시장은 그보다 훨씬 크고, 이미 큰 비중이 크로스보더입니다. Base 위 USDC 송금은 사실상 무료에 가깝습니다.
>
> 스테이블코인 레일 + 에이전트 지갑 + 오픈 A2A 프로토콜 — 사상 처음으로 LA 구매자가 동대문 마이크로 벤더에게 중간 단계 없이 1초 안에 직접 결제 가능합니다. 아직 이 셋을 한꺼번에 묶은 사람이 없어요. 우리가 했습니다.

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
