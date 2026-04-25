# 🧪 직접 테스트 가이드

> 해커톤 당일 발표 전, 모든 게 정말 동작하는지 본인이 직접 확인하기 위한 가이드.
> 위에서 아래로 순서대로 따라가면 됩니다.

---

## 1. 서버 띄우기 (한 번에)

```bash
cd /home/robert/work/base_eth/dflow
export PATH="$HOME/.npm-global/bin:$PATH"

# (옵션) Flock 라이브 LLM 쓰려면:
echo "FLOCK_API_KEY=sk-Rliok1Orh8MHYpmx0fPZmQ" > apps/buyer-agent/.env.local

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
     · seller-ddm-a  DDM Vendor A (Migliore)
     · seller-ddm-b  DDM Vendor B (APM Luxe)
     · seller-ddm-c  DDM Vendor C (Doota)
   [RFQ] → seller-ddm-a  rfq_id=rfq_xxxxxxxxxx
   [QUOTE] ← seller-ddm-a  DDM-SHI-XXX "..." @ $28.65 (ship 3d, 234ms)
   ```
3. 우측 가운데 — Quote 카드 **3개** 등장 (각 셀러마다 다른 가격)
4. 첫 번째 카드에 **★ best match** 노란 뱃지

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

# 3. 셀러에게 직접 RFQ 한 통
curl -s -X POST http://localhost:3011/api/rfq \
  -H "content-type: application/json" \
  -H "x-seller-id: seller-ddm-b" \
  -d '{
    "rfq_id":"rfq_test",
    "buyer_agent_id":"me",
    "buyer_wallet":"0x1111111111111111111111111111111111111111",
    "intent":{"category":"jacket","style_tags":["casual"],"budget_usdc":120,"size":"L","language":"en"},
    "created_at":"2026-04-25T10:00:00Z"
  }' | python3 -m json.tool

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
- [ ] 이메일 드로어 HTML 렌더 정상
- [ ] BaseScan 링크 클릭 → 실제 (또는 DEMO) tx 페이지 열림
- [ ] 영어 프리셋 1회 추가 테스트 통과
- [ ] `docs/PITCH_DECK.html` 10장 끝까지 넘김
- [ ] `docs/DEMO_SCRIPT.md` 한 번 소리 내어 읽으면서 90초 안에 들어옴
- [ ] (선택) 라이브 모드 실 USDC 결제 1회 BaseScan에 찍힘

8개 다 체크되면 **현장 가서 그대로 쏘면 됩니다.**

---

## 부록 A. 관련 문서

| 파일 | 용도 |
|---|---|
| `README.md` | 레포 최상단 한 장 요약 |
| `docs/DEMO_SCRIPT.md` | 90초 발표 대본 + Q&A |
| `docs/ARCHITECTURE.md` | 심층 아키텍처 |
| `docs/PITCH_DECK.html` | 10슬라이드 데크 |
| `docs/REHEARSAL_CHECKLIST.md` | 4/24~4/25 체크리스트 |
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
