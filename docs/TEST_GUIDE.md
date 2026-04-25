# 🧪 직접 테스트 가이드

> 해커톤 당일 발표 전, 모든 게 정말 동작하는지 본인이 직접 확인하기 위한 가이드.
> 위에서 아래로 순서대로 따라가면 됩니다.

---

## 1. 서버 띄우기 (한 번에)

```bash
cd /home/robert/work/base_eth/dflow
export PATH="$HOME/.npm-global/bin:$PATH"

# (옵션) Flock 라이브 LLM 쓰려면 — 키는 본인 키로 교체:
echo "FLOCK_API_KEY=<your-flock-key-here>" > apps/buyer-agent/.env.local

pnpm dev
```

**기대 출력:**
```
[seller] - Local: http://localhost:3011  ✓ Ready
[buyer]  - Local: http://localhost:3001  ✓ Ready
[web]    - Local: http://localhost:3000  ✓ Ready
```

세 줄 다 떠야 정상. 안 뜨면 [§6 트러블슈팅](#6-트러블슈팅)으로.

---

## 2. 메인 데모 (http://localhost:3000)

### Step 1 — 첫 화면 체크

- [ ] 좌측 상단 **🛍️ StyleAgent** 헤더
- [ ] 우측 상단 **wallet badge** — `0x...` 주소 + `137.50 USDC` + `DEMO` 뱃지
- [ ] 좌측 — 채팅창 (프리셋 4개 pill)
- [ ] 가운데 — "Quotes from seller agents show up here…" 빈 상태
- [ ] 가운데 하단 — 검은 터미널 ("waiting for the shopper's request…")
- [ ] 우측 — Shopify Admin 패널 (초록 dot 깜빡, "🟢 live")

### Step 2 — 한국어 프리셋

프리셋 **"미니멀 오피스 셔츠 40달러 이하 M 사이즈"** 클릭 → **Send**.

**기대 동작 (5~7초 안에):**

1. 채팅: "Parsing your intent…" agent 메시지
2. 터미널 한 줄씩 흘러내림:
   ```
   [Flock/qwen3] intent → category=shirt budget=$40 size=M tags=[minimal, office]
   [ACP/http-fallback] discovered 3 seller agents on cluster:commerce
     · 🇺🇸 seller-ddm-a  Brooklyn Threads (US) [aggressive]
     · 🇯🇵 seller-ddm-b  Harajuku Atelier (JP) [warm]
     · 🇫🇷 seller-ddm-c  Le Marais Boutique (FR) [luxury]
   [RFQ] → seller-ddm-a  rfq_id=rfq_xxxxxxxxxx
   [QUOTE] ← seller-ddm-a  DDM-SHI-XXX "..." @ $X.XX (ship 5d, ~250ms)
   ...
   [score:initial] winner=q_xxxxx (0.xxx)
   [NEGOTIATE] Buyer → seller-ddm-c
   [COUNTER]   Le Marais Boutique → Buyer  [luxury]  ...
   [score:post-negotiation] winner=q_xxxxx
   [Flock/route] 🌐 picked: <one of the 3 sellers>
       💡 <한 단락 추천 사유>
       🇺🇸 Brooklyn Threads: ...
       🇯🇵 Harajuku Atelier: ...
       🇫🇷 Le Marais Boutique: ...
   ```
3. 우측 가운데 — Quote 카드 **3개** 등장 (각 셀러마다 다른 가격, **국기 + 🌍 Landed to KR** 라벨 포함)
4. **post-negotiation winner** 카드에 **★ best match** 노란 뱃지

### Step 3 — 결제

**Buy** 버튼 클릭 (어느 카드든). 모달이 뜨면서 **4단계 체크리스트**:

| 단계 | 시점 | 확인 |
|---|---|---|
| 1. Quote 선택 | 즉시 | ✓ 초록 |
| 2. 402 Payment Required | ~50ms | `pay 28.65 USDC → 0x1234…` |
| 3. AgentKit USDC 송금 | 1.8~2.6s | tx `0x…` block 12866977 mode DEMO |
| 4. 주문 생성 | 즉시 | Order #1042 · EMS EE…KR · ETA 5d |

- [ ] 모든 단계 ✓ 초록
- [ ] 우측 하단 **"View on BaseScan →"** 클릭하면 실제 BaseScan 페이지 열림 (Sepolia, 빈 tx)
- [ ] **"View confirmation email"** 클릭 → 우측에서 이메일 드로어 슬라이드인 (Shopify 컬러 HTML)

### Step 4 — Shopify 폭포수

모달 닫지 말고 **우측 Shopify Admin 패널** 보면:

1. 새 주문 카드가 **파란 flash**로 등장
2. **0.8s** — `✉ email sent` chip 초록으로
3. **1.2s** — `📦 inventory -1` chip 초록으로
4. **2.0s** — `🚚 label printed` chip 초록으로
5. **3.5s** — 상태가 **Processing → In Transit** (파란 chip)

- [ ] 헤더의 **wallet 잔액**이 137.50 → 108.85 USDC로 노란 flash 애니메이션과 함께 감소

---

## 2.5 🌍 크로스보더 시나리오 (Scenario H — 새 기능)

프리셋 **첫 번째 줄**: `파란 반팔 셔츠 50달러 이하 M 미국 일본 프랑스 다 비교해줘` 클릭 → Send.

**§2와 동일한 흐름이지만 다음 5가지를 추가로 반드시 확인**:

- [ ] sellers_found 로그에 **🇺🇸 / 🇯🇵 / 🇫🇷 국기** 3개 모두 등장
- [ ] 각 Quote 카드에 **🌍 Landed to KR: X.XXXXXX USDC · ship Y · customs Z** 보조 라벨 (3장 다 다른 값)
- [ ] 협상 라운드에서 가격이 깎이면 카드의 landed cost 라벨도 **자동 갱신** (customs는 가격 비례로 줄어야 함)
- [ ] 마지막에 `[Flock/route] 🌐 picked: ...` 한 줄 + 다음 줄 들여쓰기로 한 단락 추천 사유 등장
- [ ] 추천 후보 비교가 **세 줄로 나란히** 출력 (item + ship + customs = total + 배송일)

**Flock 죽었을 때 (FLOCK_API_KEY 비움)**: best_route 한 줄이 deterministic 폴백 ("X 셀러가 통관·배송 포함 가장 낮은 …")으로 나옵니다. 이게 떠도 정상.

**셀러 1명 timeout 시뮬레이션** (옵션):
```bash
# 첫 데모 시작 직후 seller 죽이기
pkill -f "next dev.*seller-agent"
# → quote_received 2개만 옴, best_route는 2개로 비교 진행. 셀러 다시 살리려면 pnpm dev:seller
```

---

## 3. 영어 / 다른 시나리오 테스트

```
프리셋 #2: "street oversized black tee under $50"
프리셋 #3: "여름 린넨 셔츠 베이지 $60 이하"
프리셋 #4: "casual summer dress under 80 usdc"
```

각각 **다른 카테고리/스타일**의 quote가 나오는지 확인 (shirt → tee → dress).

**자기가 쓴 자유 텍스트도 테스트:**

- `"가벼운 자켓 하나, 봄에 입을 거. 100달러 이하"` → category=jacket
- `"50000원짜리 깔끔한 바지"` → 자동으로 USDC 환산 (≈ $37)

---

## 4. 직접 endpoint 찔러보기 (개발자 검증)

서버 띄운 상태에서 별도 터미널:

```bash
# 1. 지갑 상태
curl -s http://localhost:3001/api/wallet | python3 -m json.tool

# 2. 셀러 레지스트리
curl -s http://localhost:3001/api/agents | python3 -m json.tool

# 3. 셀러에게 직접 RFQ 한 통 — 일본 셀러 응답에 origin_country=JP, customs_fee_usdc 등이 박혀 있어야 함
curl -s -X POST http://localhost:3011/api/rfq \
  -H "content-type: application/json" \
  -H "x-seller-id: seller-ddm-b" \
  -d '{
    "rfq_id":"rfq_test",
    "buyer_agent_id":"me",
    "buyer_wallet":"0x1111111111111111111111111111111111111111",
    "intent":{"category":"shirt","style_tags":["minimal"],"budget_usdc":120,"size":"M","language":"en"},
    "created_at":"2026-04-25T10:00:00Z"
  }' | python3 -m json.tool

# 같은 요청을 us / fr 셀러로 — landed cost가 다른지 한눈에 비교
for s in seller-ddm-a seller-ddm-b seller-ddm-c; do
  echo "=== $s ==="
  curl -s -X POST http://localhost:3011/api/rfq \
    -H "content-type: application/json" -H "x-seller-id: $s" \
    -d '{"rfq_id":"rfq_x","buyer_agent_id":"me","buyer_wallet":"0x1111111111111111111111111111111111111111","intent":{"category":"shirt","style_tags":["minimal"],"budget_usdc":120,"size":"M","language":"en"},"created_at":"2026-04-25T10:00:00Z"}' \
    | python3 -c "import sys,json; q=json.load(sys.stdin)['quote']; print(f\"  {q['origin_country_flag']} {q['seller_name']}: item ${q['price_usdc']} + ship ${q['shipping_fee_usdc']} + customs ${q['customs_fee_usdc']} = landed ${q['total_landed_cost_usdc']}\")"
done

# 4. x402 challenge 확인 (no payment header → 402)
curl -i -X POST http://localhost:3011/api/order \
  -H "content-type: application/json" \
  -d '{
    "quote_id":"q_test","sku":"DDM-JAC-001","title":"Test",
    "image_url":"https://picsum.photos/seed/x/400/600",
    "size":"M","buyer_wallet":"0x1111111111111111111111111111111111111111",
    "amount_usdc":50
  }' 2>&1 | head -20
# → 402 + x-payment-* 헤더 떠야 정상

# 5. 셀러의 Shopify SSE 스트림 (3초간 listen)
timeout 3 curl -sN http://localhost:3011/api/quote/stream
```

---

## 5. 슬라이드 데크 확인

```bash
# 브라우저에서 직접 열기
xdg-open file:///home/robert/work/base_eth/dflow/docs/PITCH_DECK.html
# 또는
firefox /home/robert/work/base_eth/dflow/docs/PITCH_DECK.html
```

- [ ] 첫 화면 `StyleAgent.` 그라데이션 hero
- [ ] **→** 키 / 스페이스로 다음 슬라이드 (총 10장)
- [ ] **숫자키 1~9** 로 점프
- [ ] 마지막 슬라이드 `Your next purchase — your agent's first job.`

---

## 6. 트러블슈팅

| 증상 | 원인 | 해결 |
|---|---|---|
| 포트 이미 사용 중 | 이전 dev 서버 안 죽음 | `pkill -f "next dev"; sleep 2` |
| `pnpm: command not found` | PATH 미설정 | `export PATH="$HOME/.npm-global/bin:$PATH"` |
| Quote가 1~2개만 뜸 | 셀러가 카테고리 매칭 실패 | 정상. 다른 프리셋으로 테스트 |
| 모든 셀러가 NO_MATCH | 예산 너무 낮음 (예: $5) | 예산 $30+ 로 올려서 재시도 |
| 결제 모달이 멈춤 | demo wallet 첫 호출 지연 | 한 번 더 시도 (캐시 후 빨라짐) |
| Shopify 패널 비어있음 | SSE 프록시 버퍼링 | URL 끝에 `?direct=1` 붙여서 재로딩 |
| BaseScan 누르면 "tx not found" | tx 가짜 (DEMO_MODE) | 정상. 라이브로 가려면 CDP 키 + DEMO_MODE 제거 |

---

## 6.5 🛍️ Shopify LIVE 모드 테스트 (새 기능, 선택)

`SHOPIFY_*` 셋팅이 있으면 셀러가 **진짜 draft order**를 만들고 인보이스 이메일을 발송합니다.
없으면 mock 폭포수만 도는 기존 동작.

### Step 1 — 환경 변수
프로젝트 루트 `.env` 또는 `apps/seller-agent/.env.local`:
```bash
SHOPIFY_STORE_DOMAIN=yourstore.myshopify.com
SHOPIFY_CLIENT_ID=...                  # Dev Dashboard custom app
SHOPIFY_CLIENT_SECRET=...
SHOPIFY_API_VERSION=2025-01
```

스코프는 **write_orders + write_draft_orders + write_inventory** 필수.

### Step 2 — 토큰 교환 1줄 검증
```bash
curl -sX POST "https://$SHOPIFY_STORE_DOMAIN/admin/oauth/access_token" \
  -d grant_type=client_credentials \
  -d client_id=$SHOPIFY_CLIENT_ID \
  -d client_secret=$SHOPIFY_CLIENT_SECRET | jq .access_token
```
`null`이면 키 잘못됨 — env 다시 확인. token이 떨어지면 통과.

### Step 3 — 스토어 상품 1개 이상
Shopify Admin → Products → "Add product" — 아무 거나 한 개. **gift card는 안 됨** (코드가 첫 non-gift-card variant를 픽).

### Step 4 — 데모 결제
§2 또는 §2.5 흐름 그대로 → Buy.

**기대 동작**:
- 결제 모달의 4단계 ✓ 후, 주문 라인에 **초록 `SHOPIFY LIVE`** 뱃지 점등 (mock일 땐 회색 `MOCK`)
- 좌측 SSE 로그에 `[shopify·LIVE] order #XXXX created` 표시
- 다음 줄 들여쓰기: `🔗 admin: https://yourstore.myshopify.com/admin/orders/...`
- 모달 푸터에 **초록 `📦 View in Shopify admin →`** 버튼이 추가로 등장 → 클릭 시 새 탭에서 진짜 Shopify 백오피스 열림 (`paid` 상태)
- Shopify 측 invoice 이메일이 스토어 owner 이메일로 발송됨 (~10초 내)

### Step 5 — 폴백 검증
일부러 `SHOPIFY_CLIENT_SECRET` 한 글자 망가뜨리고 재시작:
- 결제는 정상 동작해야 함 (mock 폭포수)
- 뱃지가 `MOCK`으로 떨어지고 `📦 View in Shopify admin` 버튼은 안 보여야 함
- 서버 로그에 `[shopify] real API failed, falling back to mock: ...` 한 줄 출력

### Trouble
| 증상 | 원인 | 해결 |
|---|---|---|
| 토큰 200 OK인데 draft_orders 401 | 스코프 부족 | Dev Dashboard에서 write_draft_orders 추가 후 재설치 |
| `Shopify store has no orderable products` | gift card만 있음 | 일반 product 1개 추가 |
| 모달엔 LIVE인데 admin URL 안 보임 | 브라우저 캐시 | Ctrl+F5 |

---

## 7. 라이브 모드 (실제 Base Sepolia 결제)

CDP 키 받았으면 **buyer-agent에만** `.env.local`:

```bash
cat > apps/buyer-agent/.env.local <<'EOF'
FLOCK_API_KEY=sk-Rliok1Orh8MHYpmx0fPZmQ
CDP_API_KEY_ID=...
CDP_API_KEY_SECRET=...
CDP_WALLET_SECRET=...
NETWORK_ID=base-sepolia
DEMO_MODE=0
EOF

# 처음 한 번만 — agentkit 옵셔널 패키지 설치
pnpm add -F @styleagent/buyer-agent @coinbase/agentkit

pnpm dev
```

이제 wallet badge가 `LIVE` 초록 뱃지로 변하고, Buy 시 **진짜 Base Sepolia tx**가 발생합니다. BaseScan 링크가 실존하는 트랜잭션을 보여주면 라이브 성공.

---

## 8. 합격 체크리스트 (1등 가능 상태)

- [ ] 메인 데모 1회 풀 플로우 끝까지 성공 (intent → quote → 결제 → Shopify 폭포수)
- [ ] 🌍 **크로스보더 시나리오** 1회 통과 — 국기 3개, landed cost 라벨, best_route 한 단락 모두 등장
- [ ] 협상 후 카드의 landed cost 라벨이 자동 갱신됨 (원가 strike-through)
- [ ] 이메일 드로어 HTML 렌더 정상
- [ ] BaseScan 링크 클릭 → 실제 (또는 DEMO) tx 페이지 열림
- [ ] 영어 프리셋 1회 추가 테스트 통과
- [ ] `docs/PITCH_DECK.html` 10장 끝까지 넘김
- [ ] `docs/DEMO_SCRIPT.md` 한 번 소리 내어 읽으면서 90초 안에 들어옴
- [ ] (선택) 🛍️ Shopify LIVE 1회 — `SHOPIFY LIVE` 뱃지 + admin URL 버튼 + 진짜 paid order
- [ ] (선택) 라이브 모드 실 USDC 결제 1회 BaseScan에 찍힘

10개 다 체크되면 **현장 가서 그대로 쏘면 됩니다.**

---

## 9. 🎬 녹화용 시나리오 가이드 — 3 takes

3개 프리셋이 그대로 3개의 독립 take로 매핑됩니다. **세 개 다 녹화한 뒤 가장 깨끗한 Take 1을 본 영상으로** 사용하세요. Take 2/3은 백업 + 심사위원 Q&A 답변용 footage.

각 take의 구조:
- **사전 준비** — 녹화 버튼 누르기 직전 체크
- **타임라인** — 초 단위 액션 + 화면 + 멘트
- **검증** — 영상이 통과인지 알 수 있는 체크리스트
- **NG 사유** — 보이면 즉시 take 폐기하고 재녹화

---

### 🎥 Take 1 · 🌍 Cross-border headline (90s) — **MUST HAVE**

데모 영상 1개만 만든다면 **이거**. 시각적 임팩트 가장 큼 — 한 입력에 9가지 결과(국기 3개 · landed cost 라벨 3개 · best_route 한 단락 · 협상 자동 재계산)가 다 터짐.

#### 사전 준비
- [ ] WalletBadge 잔액 ≥ 0.05 USDC (faucet 직후 1분 대기로 polling 안정화)
- [ ] 좌측 SSE 로그 패널 비어있음 (Ctrl+Shift+R로 새로고침 후 5초 대기)
- [ ] 결제 모달, 이메일 드로어 닫혀있음
- [ ] OS 알림 무음, Slack/iMessage 종료
- [ ] OBS / QuickTime 녹화 시작 → **3초 dead air** 후 본격 액션

#### 타임라인 (90s 1-take)

| t (s) | 액션 | 멘트 (한 줄) |
|---|---|---|
| 0 | wallet badge에 마우스 hover (잔액 보여주기) | "온체인에서 직접 USDC를 들고 다니는 AI 쇼퍼입니다." |
| 4 | **프리셋 #1 클릭** (`파란 반팔 셔츠 50달러 이하 M 미국 일본 프랑스 다 비교해줘`) → Send | "한국 사용자가 외국 셔츠를 찾는다고 해보죠." |
| 8 | sellers_found 등장 — 🇺🇸/🇯🇵/🇫🇷 국기 3개 | "Flock이 의도를 파싱하고, ACP로 셀러 3명을 발견합니다." |
| 14 | Quote 카드 3장 → **🌍 Landed to KR 라벨 마우스로 짚기** | "각 셀러가 자기 통관율 5/8/10%로 견적을 보냅니다." |
| 22 | 협상 라운드 — COUNTER 메시지 등장, 가격 strike-through | "Buyer가 LLM으로 협상 메시지를 만들어 셀러 셋을 동시에 압박합니다." |
| 35 | **best_route 한 단락 등장 → 잠깐 멈춰서 천천히 읽음** | "Flock이 가격·배송·관세를 종합해 한 단락으로 추천 — 일본 셀러입니다." |
| 42 | ★ best 카드 Buy 클릭 | "추천 셀러로 결제." |
| 46 | 결제 모달 4단계 진행 (402 → AgentKit → Shopify) | "x402 402 응답, AgentKit이 Base Sepolia에서 USDC 송금." |
| 58 | payment_confirmed → BaseScan 새 탭 클릭 → 트랜잭션 잠깐 보여주고 메인 탭 복귀 | "온체인 트랜잭션 — BaseScan에서 직접 검증 가능합니다." |
| 70 | Shopify 뱃지 + admin URL (LIVE일 때) 또는 폭포수 (mock일 때) 강조 | "결제 즉시 셀러의 Shopify에 진짜 draft order가 들어가고 인보이스 메일이 나갑니다." |
| 82 | 손 떼고 미소 | (끝) |

#### 검증 — 영상 한번 보면서 체크
- [ ] 🇺🇸/🇯🇵/🇫🇷 국기가 한 번이라도 화면에 보임 (sellers_found 또는 카드 라벨)
- [ ] 🌍 Landed to KR 라벨이 카드 3장 모두에 떴고 값이 다름
- [ ] best_route 한 단락이 끊김 없이 등장 (5초 이상 연속 표시)
- [ ] 협상 후 카드 가격에 strike-through 등장 (협상 성공 시각 증거)
- [ ] 결제 모달 4단계 모두 ✓ 초록
- [ ] BaseScan 탭이 잘 열렸음 (검은 화면이나 404 X)
- [ ] 90초 이내 종료
- [ ] 멘트 끊김/말 더듬기 ≤ 1회

#### NG 즉시 재녹화 사유
- ❌ Flock 5초 이상 무응답 (intent 또는 best_route) — 재시작 후 새 take
- ❌ 셀러 1명 NO_MATCH — 그대로 가도 OK이지만 멘트 한 줄 추가 필요 ("프랑스 셀러는 시차로 응답이 늦네요")
- ❌ payment_confirmed 안 뜸 / 모달 멈춤 — take 폐기
- ❌ best_route가 deterministic 폴백 한 줄로만 나옴 — `FLOCK_API_KEY` 채우고 buyer agent 재시작
- ❌ Shopify LIVE인데 admin URL 안 뜸 — 캐시 클리어 후 재시도

---

### 🎥 Take 2 · 🇰🇷 한국어 협상 워크호스 (60s) — 백업

H가 망가졌을 때 본 영상으로 쓸 수 있는 **안전한 컷**. Scenario A(협상) + G(underdog 역전) 효과가 한 번에.

#### 사전 준비
- [ ] Take 1과 동일
- [ ] 추가: 잔액 ≥ 0.03 USDC

#### 타임라인 (60s 1-take)

| t (s) | 액션 | 멘트 |
|---|---|---|
| 0 | wallet badge hover | "같은 에이전트에 이번엔 cross-border 키워드 없이." |
| 3 | **프리셋 #2 클릭** (`미니멀 오피스 셔츠 40달러 이하 M 사이즈`) → Send | "일반 협상 흐름을 보여드립니다." |
| 8 | Quote 3장 등장 | "셀러 3명이 병렬로 견적을 보냅니다." |
| 18 | 협상 라운드 — strike-through 등장 시 가리키기 | "Buyer가 가격 협상을 시도하고, 셀러는 퍼소나에 따라 카운터 — A는 공격적 -10%, B는 따뜻하게 -4%, C는 가격 대신 배송 perk." |
| 32 | post-negotiation winner 변동 강조 | "처음엔 가장 비쌌던 셀러가 협상 후 winner — re-rank의 위력입니다." |
| 40 | Buy → 결제 모달 4단계 | "결제까지 풀 사이클." |
| 56 | END | (끝) |

#### 검증
- [ ] 가격 strike-through가 한 번 이상 등장 (= 협상 성공 시각 증거)
- [ ] post-negotiation winner가 initial winner와 다름 (Underdog 효과)
- [ ] 결제까지 60초 안에 도달

---

### 🎥 Take 3 · 🇺🇸 영어 + 카테고리 점프 (45s) — Q&A footage

심사위원 "다른 언어도?" 또는 "셔츠만 되나요?" 질문에 한 클립으로 동시 답변. 본 영상에 합치지 않아도 됨.

#### 사전 준비
- [ ] Take 1·2와 동일

#### 타임라인 (45s)

| t (s) | 액션 | 멘트 (영어 권장 — 동영상 톤 통일) |
|---|---|---|
| 0 | preset row 가리키기 | "Same agent, two more questions." |
| 3 | **프리셋 #3 클릭** (`minimal black hoodie under $45 size M`) → Send | "Input switches to English." |
| 8 | 영어 SSE 로그 — 협상 발화까지 영어 | "Flock detects language and switches all six to nine calls." |
| 18 | hoodie 카테고리 카드 (셔츠 X) 가리키기 | "Catalog has five categories — agent jumps category instantly." |
| 28 | Buy → 결제 모달 | "Same x402 path." |
| 40 | END | (끝) |

#### 검증
- [ ] SSE 로그의 협상 발화가 영어 (한국어 섞임 X)
- [ ] 카드의 카테고리가 hoodie/jacket/outerwear 류 (shirt 아님)
- [ ] 결제까지 45초 안에 도달

---

### 권장 녹화 세션 진행 (총 ~60분)

```
00:00  환경 점검 (§0 pre-flight) + dry-run 1회
00:15  Take 1 시도 #1 — 보통 NG (멘트 더듬, 타이밍)
00:20  복기 + 5분 휴식
00:25  Take 1 시도 #2 — 보통 OK
00:35  Take 1 시도 #3 — 가장 좋은 거 본 영상으로
00:45  Take 2 시도 (1~2회면 충분)
00:55  Take 3 시도 (1회면 충분)
01:00  편집 — Take 1 본편 + Take 2/3 footage 따로 보관
```

**컷 편집 팁**:
- Take 1 첫 3초 dead air + 마지막 dead air 잘라내기 → 순 84초 컷
- Lower-third로 핵심 키워드 자막 (Flock · ACP · x402 · AgentKit · Base Sepolia · ERC-8004) 깜빡 표시
- best_route 단락 등장 부분에 **0.5초 zoom-in** 효과 — 이게 데모 임팩트의 정점

---

### 무대 발표 vs 녹화 영상 — 다른 점

| 항목 | 무대 발표 | 녹화 영상 |
|---|---|---|
| 길이 | 90초 엄수 | 60~120초 (편집 자유) |
| 폴백 | 멘트로 즉석 커버 | NG → 재녹화 |
| BaseScan 클릭 | 심사위원에게 권유 | 본인이 클릭 후 다시 메인 탭 |
| 멘트 톤 | 격앙된 self-promotion 톤 OK | 차분한 narration 톤 권장 |
| 시선 | 심사위원 한 명씩 | 카메라 X — 화면 집중 |

녹화 영상은 **편집권이 있으니 천천히 정확하게**, 무대는 **속도와 자신감**.

---

## 부록 A. 관련 문서

| 파일 | 용도 |
|---|---|
| `README.md` | 레포 최상단 한 장 요약 |
| `docs/DEMO_SCRIPT.md` | 90초 압축 발표 대본 + Q&A |
| `docs/PITCH_SCRIPTS.md` | **8분 발표용 슬라이드별 영문/한글 스크립트** |
| `docs/PITCH_DECK.html` | 10슬라이드 영문 데크 (라이브 데모 임베드 + 스크립트 오버레이) |
| `docs/DEMO_SCENARIOS.md` | 시나리오 H (크로스보더) 포함 8개 시나리오 |
| `docs/ARCHITECTURE.md` | 심층 아키텍처 |
| `docs/REHEARSAL_CHECKLIST.md` | 데모 day 체크리스트 |
| `docs/RECORDING_AND_TEST_GUIDE.md` | 녹화 샷리스트 + 드라이런 (combo) |
| `docs/SHOPIFY_INTEGRATION.md` | Shopify Dev Dashboard 앱 등록 가이드 |
| `docs/TEST_GUIDE.md` | 이 파일 — 직접 손으로 테스트 |

## 부록 B. 빠른 명령 모음

```bash
# 모든 서버 죽이기
pkill -f "next dev"

# 깨끗하게 재시작
rm -rf apps/*/.next
pnpm dev

# 타입체크 전체
pnpm -r typecheck

# 종속성 재설치
rm -rf node_modules apps/*/node_modules packages/*/node_modules
pnpm install

# 포트 확인
ss -tln | grep -E ':300[01]|:3011'
```
