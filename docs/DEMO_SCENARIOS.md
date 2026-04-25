# 🎬 Extended Demo Scenarios — 1~2 minute deep-dives

Use these after the 90-second pitch (`DEMO_SCRIPT.md`) when judges ask "show me more" or during Q&A. Each is **self-contained**, **resilient** to a single failure, and **shows a different tech axis**.

| # | Title | Time | Hero tech |
|---|---|---|---|
| A | **Negotiation Showdown** | 90s | Flock LLM (3 personas) + ACP envelope |
| B | **Trust That Compounds** | 60s | ERC-8004 ReputationRegistry on Base Sepolia |
| C | **Faucet → Spend → Repeat** | 90s | CDP Faucet API + AgentKit + x402 |

---

## Scenario A — Negotiation Showdown (90s)

**What it shows**: Flock-powered agent-to-agent haggling. Three sellers, three personas, three different replies — all real LLM calls.

### Setup
- Open http://localhost:3000
- Wallet badge ≥ 0.05 USDC (faucet first if low)
- Reset chat panel (clear log if cluttered)

### Run
1. Type `미니멀 오피스 셔츠 50달러 이하 M` → Enter.
2. **Point at the negotiation log** (center-bottom panel) as it fills:
   - `[Flock/qwen3] intent → category=shirt budget=$50…`
   - 3× `[QUOTE]` cards land.
   - `[Flock] match …` → 한 줄 매치 설명이 카드에 박힘.
   - `[score:initial]` 첫 등수 표시.
3. **여기가 하이라이트**:
   ```
   [NEGOTIATE] Buyer → seller-ddm-a
       💬 "다른 셀러는 0.0029 USDC 견적 줬어요. 5%만 깎아주실 수 있나요?"
   [COUNTER] Vendor A → Buyer  [aggressive]  -7% off
       💬 "오케이, 7% 깎아드릴게요. 더는 안 됩니다."
   [NEGOTIATE] Buyer → seller-ddm-b
   [COUNTER] Vendor B → Buyer  [warm]  -4% off
       💬 "원단이 좋아서 많이는 못 빼요. 4%만 양보할게요."
   [REJECT]  Vendor C → Buyer  [luxury]  +1d ship 대신 가격 유지
       💬 "가격은 그대로지만 1일 빠른 배송과 무료 포장 넣어드릴게요."
   [score:post-negotiation] winner=q_xxxx (rank 변동!)
   ```
4. Quote 카드의 가격에 **취소선 + 새 가격** 보임 (예: ~~0.005000~~ 0.004650 USDC).
5. 그대로 베스트 카드 Buy → x402 → 결제 → reputation +1.

### 말할 포인트
- "**셀러마다 다른 퍼소나** — Flock LLM이 매 견적마다 호출되고 있어요."
- "협상 후 **랭킹이 바뀌는** 게 핵심입니다 — 진짜 상거래 협상의 시뮬레이션."
- "모든 메시지가 **ACP envelope 헤더**로 라벨링되어, 진짜 ACP 샌드박스로 그대로 옮겨갈 수 있습니다."

### Fallback
- LLM 호출 늦으면: "Flock 응답 대기 중이에요 — 보통 1초 안에 떨어집니다." 메시지 도착하면 그대로 진행.
- 협상 라운드가 모두 reject 나오면: "이번 셀러들이 강경한 날이네요" 농담 후 그대로 best 구매.

---

## Scenario B — Trust That Compounds (60s)

**What it shows**: ERC-8004 reputation accruing onchain — same 셀러로 3번 사면 카운트가 0→1→2→3 누적, 다른 셀러는 0인 채로 비교.

### Setup
- 충분한 잔액 (3 × 0.005 USDC = 0.015 USDC + gas)
- 협상 시나리오 직후 이어서 해도 좋음

### Run
1. 첫 구매: `미니멀 셔츠 M` → Vendor A 카드 Buy.
2. Quote 카드의 reputation 배지: `⛓ 1 deals · 0.005 USDC` 표시 확인.
3. 두 번째 검색 (같은 키워드 재입력) → Vendor A의 reputation 이미 `⛓ 1 deals` 표시.
4. Vendor A 또 Buy → `⛓ 2 deals · 0.010 USDC` 로 onchain update.
5. 한 번 더 → `⛓ 3 deals · 0.015 USDC`.
6. **다른 셀러 카드는 여전히 0**: 시각적으로 비교 가능.
7. reputation 배지 클릭 → BaseScan 컨트랙트 페이지 열림 → 누가 봐도 검증 가능.

### 말할 포인트
- "이건 **자체 배포한 ERC-8004 호환 ReputationRegistry**입니다 — `0x6e5C5c…`."
- "결제 직후마다 buyer EOA가 `recordInteraction(seller, amount, txHash)`을 호출하고 onchain에 누적됩니다."
- "셀러를 처음 본 buyer가 — **컨트랙트 한 줄 view로 신뢰도를 확인**하고 거래합니다. ENS의 sequel이 되는 표준입니다."

### Fallback
- RPC 늦으면 reputation 배지가 `⛓ 0` 채로 보일 수 있음 — "잠시 RPC 캐시 갱신 중입니다, 8초 polling으로 곧 업데이트됩니다."

---

## Scenario C — Faucet → Spend → Repeat (90s)

**What it shows**: Coinbase CDP Faucet API + AgentKit ViemWalletProvider + x402 — agent가 자기 잔액을 인지하고 보충하고 다시 거래.

### Setup
- WalletBadge 잔액이 거의 0 (작게 만들기 위해 미리 5~6 결제)
- 또는 데모용 별도 새 EOA를 미리 .env에 세팅하고 faucet 한 번도 안 받은 상태

### Run
1. 채팅창에 `casual hoodie under $30 size L` 입력 → Enter.
2. Quote 받고 → Buy 클릭 → **잔액 부족 에러** 모달 (`InsufficientFundsError`).
3. WalletBadge의 **🚰 Faucet 버튼** 클릭.
   - "Claiming…" → "✓ Faucet" + tx hash 첫 10자.
   - 5초 안에 **잔액이 +1.000000 USDC**로 polling으로 변동.
4. 같은 카드 Buy 다시 클릭 → 이번엔 성공.
5. payment_confirmed → BaseScan link → reputation update.

### 말할 포인트
- "**Coinbase Developer Platform Faucet API**를 직접 호출했습니다 — `cdp.evm.requestFaucet({network: 'base-sepolia', token: 'usdc'})`."
- "**24시간당 10회**까지 가능하니 데모 중 끝없이 충전 가능합니다."
- "결제 path는 **AgentKit의 ViemWalletProvider를 거쳐 send 됩니다** — provider가 viem 위에 얹혀있고, 이는 production CDP Server Wallet으로 한 줄 swap 가능합니다."
- "Wallet badge에서 보이는 'EOA' 배지가 'AgentKit/ViemWalletProvider'를 의미합니다 — 백엔드 `/api/wallet`이 provider name도 노출합니다."

### Fallback
- Faucet API 24h 한도 초과 시: "이 주소는 오늘 충전 한도 초과네요 — `https://portal.cdp.coinbase.com/products/faucet`에서 수동 청구 가능합니다." 그리고 외부 portal 링크 클릭.

---

## Scenario D — Multilingual Switch (60s)

**What it shows**: Same StyleAgent serves Korean + English speakers with **all** Flock outputs language-aware.

### Run
1. 첫 입력: `미니멀 오피스 셔츠 40달러 이하 M`
   - 모든 SSE 메시지가 한국어로 출력 (셀러 PR · 매치 설명 · 협상 발화 · 카운터 답변).
   - 협상 라운드: `"안녕하세요, 다른 셀러는 0.0029 USDC..."` 식.
2. **새 채팅 입력**: `minimal black hoodie under $45 size M`
   - 같은 셀러들이 이번엔 영어로 PR/협상.
   - 카운터 메시지: `"OK, 7% off. That's the floor."` 식.
3. Buy → BaseScan 확인.

### 말할 포인트
- "intent_parsed의 language 필드가 한국어(ko)/영어(en)를 감지하고 — Flock 호출 6~9건 모두 같은 언어로 응답합니다."
- "셀러 퍼소나는 동일하지만 톤이 언어에 맞춰 자연스러워집니다."

---

## Scenario E — Category Jump (75s)

**What it shows**: 5개 카테고리(shirt/pants/dress/jacket/accessory) 매칭 — 카탈로그 폭과 매칭 정확도.

### Run
1. `미니멀 오피스 셔츠 40달러 이하 M` → 셔츠 카드 3장.
2. 그대로 `winter wool coat black under 200 usdc size L` → **자켓**으로 카테고리 자동 전환.
3. `minimal accessory bag under 35 usdc` → **악세사리** 카드.
4. 각 카테고리에서 Flock 매치 설명이 어떻게 다른지 강조 (예: 자켓에선 "winter formal" 키워드 살림).

### 말할 포인트
- "카탈로그가 180개, 5 카테고리 — 셀러마다 ~35% 서브셋만 보유해서 RFQ 응답이 자연스럽게 differential."
- "카테고리 매칭은 intent.category와 product.category가 정확히 일치해야 통과 — false-positive 방지."

---

## Scenario F — Reputation Tilts the Race (90s)

**What it shows**: 같은 가격이어도 ERC-8004 reputation 차이가 buyer 결정을 바꾸는 시뮬레이션.

### Setup
- Vendor A에 미리 5번 결제해서 `⛓ 5 deals` 만들어둠 (시나리오 B 이용).
- 다른 두 셀러는 0 deals.

### Run
1. `미니멀 셔츠 M` 검색.
2. 견적 3장 중 Vendor C가 살짝 더 싸지만, A의 reputation 배지가 5건 — 카드의 시각적 priors가 명확히 다름.
3. 사용자가 의도적으로 **Vendor A 카드를 Buy** ("같은 가격이면 검증된 셀러를 선택").
4. A의 reputation이 6 deals로 +1 → 격차 벌어짐.

### 말할 포인트
- "**Reputation은 가격보다 강할 수 있다** — 우리 scoring은 가격만 보지만, UI는 reputation도 보여주고 사용자 판단의 근거가 됩니다."
- "다음 단계는 scoring.ts에 reputation_factor를 추가해 자동 가중치 적용 — 이미 데이터는 onchain에서 읽고 있습니다."

---

## Scenario G — The Underdog Wins (75s) ⭐

**What it shows**: 협상 후 **순위가 뒤집히는** 임팩트 큰 데모.

### Setup
- `미니멀 오피스 셔츠 40달러 이하 M` 검색.
- 운좋게 Vendor A(aggressive)가 가장 비싼 quote를 줘야 함 (보통 그렇게 됨).

### Run
1. 견적 도착. 초기 ranking: B (가장 쌈) > C > A.
2. 협상 라운드 시작:
   - A(aggressive)에게 buyer가 "다른 셀러 더 싸요" → A가 **-10% off** 공격적 카운터.
   - B(warm)에게 → -4% off (작게).
   - C(luxury)에게 → reject (가격 유지, 배송 perk).
3. **post-negotiation re-rank: A 1st** (가장 비쌌던 셀러가 가장 큰 양보로 winner).
4. 협상 로그를 보며 narration: "**가격 변동의 두 번째 라운드**가 끝나면 결정이 바뀝니다."
5. A 카드 Buy → BaseScan tx.

### 말할 포인트
- "이게 진짜 wholesale negotiation의 미니어처입니다 — 처음 견적이 끝이 아니라 **시작**."
- "셀러 퍼소나의 negotiation_floor_bp가 다르기 때문에 — A는 1000bp까지, B는 500bp까지, C는 200bp까지만 양보 (LLM 답변을 floor로 clamp)."
- "이 흐름이 자동화되면 — 사용자는 그냥 'best deal'만 보고 Buy 누르면 됩니다."

---

## Scenario H — Cross-Border Route Comparison ⭐⭐⭐ (90s)

**What it shows**: 한국 사용자가 외국 상품 검색 시, **3 개 나라 셀러**(🇺🇸 Brooklyn Threads, 🇯🇵 Harajuku Atelier, 🇫🇷 Le Marais Boutique)가 동시에 응답하고, **Flock LLM이 가격 + 배송 + 통관세를 종합해 최적 루트 추천**.

### Setup
- 잔액 ≥ 0.05 USDC (faucet 한 번 필요할 수 있음)
- WalletBadge에 EOA 모드 표시 확인

### Run
1. 첫 입력 — preset 첫 줄 클릭:
   ```
   파란 반팔 셔츠 50달러 이하 M 미국 일본 프랑스 다 비교해줘
   ```
2. **협상 로그 보면서**:
   - sellers_found에 🇺🇸/🇯🇵/🇫🇷 국기와 함께 셀러 3종 등장
   - 각자 LLM 한 줄 PR (퍼소나별)
   - QUOTE 카드에 **국기 + landed cost** 자동 표시:
     ```
     🇺🇸 Brooklyn Threads · ships 5d · size M
     0.005023 USDC
     🌍 Landed to KR: 0.006225 USDC · ship 0.000800 · customs 0.000402
     ```
   - 각 카드의 landed cost가 **다름** — 통관율(US 8% / JP 5% / FR 10%) + 배송비($8/$5/$12) 차이.
3. 협상 라운드 진행 (3 셀러 모두 LLM 협상 메시지).
4. **🌐 best_route 이벤트** 등장 — Flock이 종합 분석한 한 단락 추천:
   ```
   [Flock/route] 🌐 picked: Harajuku Atelier (JP)
       💡 일본 셀러가 통관세 5%·배송 3일로 가장 빠르고 종합 비용도 최저입니다.
       🇺🇸 Brooklyn Threads: 0.006225 USDC (5d)
       🇯🇵 Harajuku Atelier:  0.005430 USDC (3d)  ← winner
       🇫🇷 Le Marais Boutique: 0.007891 USDC (7d)
   ```
5. 추천된 셀러 카드 Buy → x402 → BaseScan tx.

### 말할 포인트
- "사용자는 **'파란 셔츠'라고만 입력**했는데 — 에이전트가 알아서 미국·일본·프랑스 셀러를 동시 검색하고, 통관·배송 다 계산해서 **최적 루트를 한 단락으로 요약**했습니다."
- "이게 진짜 **AI 쇼핑 에이전트의 가치** — 사용자가 직접 다국적 비교 사이트 3개 열어서 통관세 계산기 돌릴 일이 없어집니다."
- "결제도 onchain USDC 한 번에 끝 — 카드 국경, 환전 수수료, PG 수수료 전부 0."

### Fallback
- 일부 셀러 응답 늦으면 — "프랑스 셀러는 시차로 응답 늦네요" 농담 후 그대로 진행. 2개 셀러로도 best_route 동작.

---

## Combo: 90초 풀 데모 (3 시나리오 응축 버전)

시간이 정말 빠듯하면 이 흐름:

```
00:00  preset #1 클릭 (미니멀 셔츠)
00:08  intent_parsed + sellers_found + quote_received × 3
00:18  match_explained + 협상 라운드 시작 (Flock 호출 보임)
00:35  scoring re-rank 변동 강조
00:42  Buy 클릭 → x402 → AgentKit USDC transfer
00:55  payment_confirmed → BaseScan tx 보여줌 (탭 전환)
01:05  ERC-8004 reputation +1 update (carousel 5초)
01:15  Shopify 패널 워터폴 (order → email → EMS)
01:25  style_brief 출력 → "이 셔츠와 어울리는 코디 3가지" 보여주며 close
01:30  END
```

---

## 심사위원 자주 묻는 질문 + 짧은 답

| Q | A (8초) |
|---|---|
| **Flock LLM은 어디서 쓰이나요?** | 의도 파싱 + 셀러 PR + 매치 설명 + buyer 흥정 + seller 카운터 + 결제 후 스타일 브리프 — 한 트랜잭션에 **6~9회** 호출됩니다. |
| **AgentKit은 진짜 쓰는 거 맞아요?** | `/api/wallet`이 `provider: "AgentKit/ViemWalletProvider"`로 응답합니다. 모든 USDC transfer가 AgentKit `sendTransaction`을 거칩니다. |
| **ACP가 sandbox에 등록 안 된 게 약점 아닌가요?** | 모든 메시지가 ACP envelope 헤더(`x-acp-message-id`, `sender-agent`, `receiver-agent`, `message-type`, `conversation-id`)로 라벨링되어 있어 sandbox 승인되는 즉시 1줄 swap 가능합니다. |
| **ERC-8004 표준 그대로인가요?** | Reputation Registry 인터페이스 일부 (recordInteraction, getReputation)만 구현했습니다. 풀 표준의 Identity Registry는 ENS 의존이라 데모 범위 밖. |
| **결제 금액이 너무 작은데?** | `PRICE_USDC_SCALE=0.0001`로 의도적 다운스케일 — 데모 중 자금 소모 최소화. 환경변수 1줄 바꾸면 retail 가격으로 복원. |
| **Shopify는 진짜인가요?** | 현재는 mock. **`docs/SHOPIFY_INTEGRATION.md`에 실 토큰 연결 가이드가 있고**, `shopify-mock.ts`만 swap하면 즉시 실 Admin API로 갑니다. |
