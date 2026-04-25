# 🎬 Recording & Dry-run Test Guide

> 본 문서는 **2026-04-25 해커톤 데모일** 기준, 새로 추가된 두 트랙을 포함한
> **실전 테스트 흐름**과 **영상 녹화 샷리스트**를 한 곳에 정리한 가이드입니다.
>
> 새 기능 두 가지:
> 1. 🌍 **Cross-Border Route Comparison** — 🇺🇸/🇯🇵/🇫🇷 셀러 비교 + Flock LLM `best_route` 추천
> 2. 🛍️ **Shopify Admin Live** — `SHOPIFY_*` env가 채워지면 진짜 draft order + 인보이스 이메일 발송

녹화 직전에 이 문서 한 장이면 충분하도록 **체크박스 + 예상 로그 라인 + 폴백 한 줄 멘트** 까지 포함합니다.

---

## 0. Pre-flight (T-30분)

### 0.1 환경 변수
프로젝트 루트 `.env` (또는 `.env.local`) — 데모 시 최소 한 줄은 반드시 채워야 합니다.

| Var | 필수? | Demo 동작 (비워둘 시) |
|---|---|---|
| `FLOCK_API_KEY` | **필수** | 비면 buyer agent가 룰 기반 intent 파싱 + 정적 PR 문장으로 폴백. Cross-border 추천도 "deterministic cheapest" 한 줄로만 나옴. |
| `CDP_API_KEY_ID` / `CDP_API_KEY_SECRET` | 권장 | 없으면 `DEMO_MODE=1` 자동 동작 — BaseScan URL 모양만 진짜 같은 가짜 tx hash. |
| `SELLER_AGENT_WALLET_ADDRESS` (+_B,_C) | 권장 | 미설정 시 placeholder address로 협상은 되지만 결제 모달의 `pay_to`가 의미 없는 주소가 됨. |
| `SHOPIFY_STORE_DOMAIN` / `SHOPIFY_CLIENT_ID` / `SHOPIFY_CLIENT_SECRET` | **선택** | 셋 다 채우면 **Shopify LIVE 배지** 점등. 하나라도 비면 mock 폭포수만 동작. |

> 검증 한 줄: `grep -E "^(FLOCK|CDP|SELLER_AGENT_WALLET|SHOPIFY)" .env | grep -v "^#"`

### 0.2 의존성 / 빌드
```bash
pnpm install                 # warning은 OK
pnpm -r typecheck            # ✅ 4개 패키지 모두 통과해야 함
pnpm dev                     # web:3000 / buyer:3001 / seller:3011
```

세 포트 모두 `[ready]` 표시 뜰 때까지 대기 (~12s).

### 0.3 사전 잔고 체크
- 메인 데모 지갑: **최소 0.05 USDC on Base Sepolia**.
- 크로스보더 시나리오는 한 번에 quote 3개 + best_route + 결제 1건 ≈ 0.01 USDC 소모. 5번 풀 데모 돌릴 만큼은 0.1 USDC 잡으세요.
- 부족 시 wallet badge의 🚰 클릭 → CDP faucet 1 USDC 충전 (24h 10회 한도).

### 0.4 Shopify LIVE 옵션 검증 (선택 트랙)
SHOPIFY_* 셋팅한 경우만:

```bash
# 1) 토큰 교환 정상 작동하는지 1줄 체크
curl -X POST "https://$SHOPIFY_STORE_DOMAIN/admin/oauth/access_token" \
  -d grant_type=client_credentials \
  -d client_id=$SHOPIFY_CLIENT_ID \
  -d client_secret=$SHOPIFY_CLIENT_SECRET | jq .access_token

# 2) 스토어에 gift card 아닌 product가 1개라도 있어야 함 (셀러 코드가 첫 variant 픽)
#    Shopify Admin → Products → "Add product" 한 개 — Title/Price/Inventory 채우고 Active.
```

토큰이 안 떨어지면 즉시 `.env`에서 `SHOPIFY_STORE_DOMAIN` 빈 값으로 두세요 — 그러면 mock 폭포수로 깔끔하게 폴백되고, UI 배지만 `MOCK`으로 표시됩니다.

---

## 1. Dry-run Test — 두 가지 시나리오 풀 코스

녹화 전 **반드시 두 시나리오 모두 1회 이상** 끝까지 돌려보세요.
각 시나리오의 "예상 로그" 라인이 안 나오면 그 단계가 죽은 겁니다.

### 1.A 기본 플로우 (45s)
**입력**: 첫 프리셋 박스 첫 줄 → `미니멀 오피스 셔츠 40달러 이하 M 사이즈` Enter.

**예상 SSE 로그** (왼쪽 패널, 순서대로 — `[muted]` 줄은 들여쓰기로 옵니다):

```
[ACP/v1] discovered 3 seller agents on cluster:commerce
  · 🇺🇸 seller-ddm-a  Brooklyn Threads (US) [aggressive]
    💬 "8 years stocking minimal officewear — fast quotes."
  · 🇯🇵 seller-ddm-b  Harajuku Atelier (JP) [warm]
    💬 ...
  · 🇫🇷 seller-ddm-c  Le Marais Boutique (FR) [luxury]
    💬 ...
[RFQ] → seller-ddm-a  rfq_id=...
[QUOTE] ← seller-ddm-a  DDM-SHI-XXX "..." @ $X.XX (ship 5d, ~250ms)
[QUOTE] ← seller-ddm-b  ...
[QUOTE] ← seller-ddm-c  ...
[score:initial] winner=q_xxxxx (0.xxx)
[NEGOTIATE] Buyer → seller-ddm-c
[COUNTER]   Le Marais Boutique → Buyer  [luxury]  $0.0XX → $0.0XX (-200bp, capped)
... (3 negotiation rounds)
[score:post-negotiation] winner=q_xxxxx
[Flock/route] 🌐 picked: Harajuku Atelier (JP)
    💡 일본 셀러가 통관세 5%·배송 3일로 가장 빠르고 종합 비용도 최저...
    🇺🇸 Brooklyn Threads: ...
    🇯🇵 Harajuku Atelier:  ...  ← winner
    🇫🇷 Le Marais Boutique: ...
```

**오른쪽 패널 검증**:
- 카드 3장에 국기 + `🌍 Landed to KR: X.XXXXXX USDC · ship Y · customs Z` 라인 보임
- ★ 표시가 **post-negotiation winner**에 붙어 있음
- 협상으로 가격이 깎인 카드는 strike-through + 새 가격

**결제**: 추천된 카드 (또는 ★) Buy 클릭. 모달 4단계가 순차적으로 ✓:
- Buyer accepted
- 402 challenge
- USDC transfer (mode `LIVE` 또는 `DEMO`)
- Shopify cascade (`SHOPIFY LIVE` 또는 `MOCK` 배지 점등)

**Shopify LIVE인 경우**: 모달 푸터에 초록 `📦 View in Shopify admin →` 버튼이 추가로 뜸. 클릭 → Shopify 백오피스 새 탭, 방금 만든 draft order가 paid 상태로 보여야 함.

### 1.B 🌍 Cross-Border 강조 시나리오 (Scenario H, 60s)
**입력**: 프리셋 첫 줄 (다국가 키워드 포함) →
`파란 반팔 셔츠 50달러 이하 M 미국 일본 프랑스 다 비교해줘`.

**1.A와 차이점**:
- best_route 한 단락 추천이 **녹화 시 가장 시각적 임팩트** — 일부러 천천히 읽어주세요.
- 협상 후 가격이 바뀌면 카드의 `🌍 Landed to KR` 라벨도 **자동 갱신** 됩니다 (custom 비례 재계산). 이전 가격이 strike-through로 보여야 함.
- 추천된 셀러를 사도 좋고, 가장 비싼 셀러를 일부러 사서 "best_route는 추천일 뿐, 사용자 선택은 자유" 멘트도 가능.

### 1.C 폴백 시뮬레이션 (선택)
실제 데모 무대에서 발생할 수 있는 상황을 일부러 만들어서 1번 돌려보면 좋습니다:

| 시뮬레이션 | 만드는 법 | 기대 동작 |
|---|---|---|
| Flock 죽음 | `.env`에서 `FLOCK_API_KEY` 잠시 비움 + buyer 재시작 | best_route 한 줄 deterministic 폴백, 카드는 정상 |
| CDP 죽음 | `DEMO_MODE=1` 강제 | 모달 mode 표시가 `DEMO` |
| 셀러 1명 timeout | seller-agent 한 번 Ctrl-C 후 재시작 (race로 1명 무응답) | sellers_found는 3명, quote_received는 2개. best_route 2개 비교만으로 동작 |

---

## 2. 영상 녹화 — 60~90초 1-take

### 2.1 환경 세팅 (T-10분)
- [ ] 화면 해상도 **1920×1080**, 브라우저 **150% 줌** (텍스트 가독성)
- [ ] Chrome / Brave **신규 시크릿창** — 확장프로그램 알림 배제
- [ ] OS 알림 무음 + Slack/iMessage 종료
- [ ] OBS / QuickTime — 화면 + 마이크 트랙. 마이크 게인은 손뼉 한 번 쳐서 -6dB 안 넘게.
- [ ] `pnpm dev` 재시작해서 SSE 로그 깨끗한 상태로
- [ ] 결제 직전 잔고 0.05 USDC 이상 확인 (faucet 직후 1분 대기)

### 2.2 샷리스트 (촬영 순서)

녹화는 한 번에 1-take로 가능하지만, **이 순서대로 미리 마우스 동선을 정해두면** 90초 안에 끝납니다.

| t (s) | 화면 액션 | 멘트 (한 줄) |
|---|---|---|
| 0 | wallet badge 줌인 (마우스 hover) | "온체인에서 직접 USDC를 가진 AI 쇼퍼입니다." |
| 3 | 첫 프리셋 클릭 (Scenario H 다국가) | "한국 사용자가 외국 셔츠를 찾는다고 해보죠." |
| 6 | 좌측 SSE 로그 보여주며 카드 3장 등장 대기 | "Flock LLM이 의도를 파싱하고, ACP로 셀러 3명을 발견합니다." |
| 14 | QUOTE 3장에 🇺🇸/🇯🇵/🇫🇷 + landed cost 라벨 마우스로 가리킴 | "각자 자기 통관율과 배송비로 견적을 보냅니다." |
| 22 | 협상 라운드 진행 — COUNTER 메시지 강조 | "Buyer가 LLM으로 협상 메시지를 만들어 셀러 3명을 동시에 압박합니다." |
| 35 | best_route 한 줄 등장 시 일시정지 효과 | "Flock이 가격·배송·관세를 종합해 최적 루트를 추천 — 일본 셀러입니다." |
| 42 | ★ 카드 Buy 클릭 | "최적 셀러 선택." |
| 46 | 결제 모달 — 402 → AgentKit USDC → Shopify | "x402로 402 응답 받고, AgentKit이 Base Sepolia에서 USDC를 보냅니다." |
| 60 | Shopify LIVE 배지 + admin URL 강조 (LIVE 모드일 때) | "결제 즉시 셀러의 Shopify에 진짜 draft order가 들어가고 인보이스 이메일이 나갑니다." |
| 70 | BaseScan 링크 클릭 → 새 탭 | "온체인 트랜잭션 — BaseScan에서 직접 검증 가능." |
| 80 | 다시 메인 탭 | "이게 에이전트가 하는 크로스보더 커머스의 풀 사이클입니다." |
| 88 | 손 떼고 미소 | (끝) |

### 2.3 NG 컷 자주 나는 부분
- ❌ Flock이 5초 넘게 안 응답 → **녹화 중지**, 새 take. 인내 금지.
- ❌ 셀러 한 명만 NO_MATCH → 그대로 가도 best_route 2명 비교 가능 — 멘트 한 줄로 커버 ("프랑스는 시차로 응답이 늦네요").
- ❌ payment_confirmed 이전 모달 닫힘 → **다시**. 해커톤 심사위원이 가장 보고 싶어하는 컷.
- ❌ Shopify LIVE 배지가 MOCK으로 떨어졌으면 — 그대로 가도 됨. 멘트만 "오늘은 데모용 mock 폭포수로 보여드리고, 실제 prod 모드로 바꾸려면 .env 한 줄 추가입니다." 로.

### 2.4 권장 take 횟수
- 1차 (T-15분): 1-take로 흐름만. 시간 재기.
- 2차 (T-10분): 멘트 다듬어서 1-take.
- 3차 (T-5분): 본방 속도. **이 컷을 백업**으로 핸드폰에 복사.

3번 안에 만족스러운 take 못 나오면 — 이미 충분합니다. 2번째 take를 백업으로 쓰세요.

---

## 3. 제출 직전 빠른 검증 (T-1분)

```bash
# 1) 타입체크 (4 패키지)
pnpm -r typecheck

# 2) 새 기능 grep 점검 — 4개 다 나와야 함
grep -l "best_route\|order_admin_url" \
  apps/buyer-agent/app/api/chat/route.ts \
  apps/web/components/PaymentModal.tsx \
  apps/seller-agent/app/api/order/route.ts \
  packages/shared/src/types.ts

# 3) .env 누설 방지
git log --all --source -- .env 2>&1 | head -3   # 결과 비어 있어야 함
```

✅ 셋 다 통과하면 push 후 README 최상단에 Loom URL 추가하고 폼 제출.

---

## 4. 한 줄 폴백 멘트 (외워두세요)

| 무대에서 일어나면 | 외워둔 한 줄 |
|---|---|
| best_route가 안 뜸 | "Flock 추천은 옵션이고, 실제 결제 결정은 사용자 몫입니다 — 카드 점수만 보고 직접 고르겠습니다." |
| Shopify LIVE → MOCK 폴백 | "오늘은 mock 폭포수로 보여드립니다 — Shopify 키 한 줄만 더 넣으면 prod 모드로 바뀝니다." |
| 한 셀러 timeout | "시차로 프랑스 셀러 응답이 늦네요, 미국·일본 둘로 진행합니다." |
| 결제 도중 SSE 끊김 | "BaseScan 직접 보여드릴게요" — 미리 잡아둔 sample tx 탭 클릭 |

---

**Good shooting, DFlow.** 🎬
