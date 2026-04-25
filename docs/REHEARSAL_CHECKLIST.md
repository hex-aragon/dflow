# ✅ Rehearsal & Day-of Checklist

> Day-of cadence — print this, check boxes physically. Every yes = less panic at 16:40.

---

## 4/24 (전날) — 자정 전까지

- [ ] `.env.local` 3개 (web / buyer / seller) 각각 채움 (또는 루트 `.env` 하나 + `pnpm -r exec cp ...`)
- [ ] `pnpm install` 성공 (warnings OK)
- [ ] `pnpm dev` → 세 포트 모두 뜸 (3000, 3001, 3011)
- [ ] http://localhost:3000 에서 프리셋 `미니멀 오피스 셔츠 40달러 이하 M 사이즈` 한 번 끝까지 (결제 → Shopify 폭포수까지) 성공
- [ ] BaseScan 링크 클릭 → 실제 (또는 DEMO) tx 페이지 열림
- [ ] 이메일 프리뷰 드로어에서 HTML 렌더 정상
- [ ] Quicktime / OBS 으로 **1분 30초 풀 데모 녹화**, 핸드폰에 복사
- [ ] 노트북 배터리 100%
- [ ] 핫스팟 데이터 3GB+ 남음

---

## 4/25 09:30 — 10:45 (현장 체크인)

- [ ] 자리에 앉자마자 전원·와이파이 확보
- [ ] 핫스팟 **백업으로** 올려둠 (메인은 현장 와이파이로)
- [ ] 10:10 스폰서 소개 중 — Flock 멘토 얼굴 메모, Virtuals 멘토 얼굴 메모
- [ ] 멘토에게 "저희는 ACP + x402 조합 시도 중이니 막히면 찾아뵈어도 될까요?" 관계 형성
- [ ] `pnpm dev` 로컬에서 정상 동작 **재확인** (현장 네트워크에서 첫 실행 필수)
- [ ] Faucet USDC 잔고 **확인** — 최소 10 USDC 이상. 모자라면 `https://portal.cdp.coinbase.com/products/faucet` 즉시 보충.

---

## 11:00 — 15:00 (빌드 타임박스)

본 플레이북의 Block 0~3 참조. 이 레포는 이미 Block 0~4 대부분 완성 상태이므로:
- [ ] 11:00 — 환경 변수 최종화, `pnpm dev` 실행, 한 번 돌려서 이상 없는지 체크
- [ ] 12:00 — 실제 Flock 키로 LLM intent parsing 스모크 테스트 (3회)
- [ ] 13:00 — CDP 실키로 Base Sepolia 실결제 스모크 테스트 (2회, 각 $0.1 단위 권장)
- [ ] 14:00 — ACP Sandbox 등록 승인 났으면 `ACP_DISABLE=0` 로 바꾸고 한 번 돌려봄. 실패 시 되돌리기.
- [ ] 15:00 — `ARCHITECTURE.md`, `README.md` 최종 확인. 누락 없나.

---

## 15:30 — 16:30 (리허설)

데모 리허설 **3회 풀**. 각 회차 녹화.

- [ ] **R1** (15:30) — 한 번 흐름대로. 시간 재기. 걸리는 부분 메모.
- [ ] **R2** (15:50) — R1 피드백 반영. 멈춤 구간 말로 때움.
- [ ] **R3** (16:10) — 본방 속도로. 발성 연습. 시선 처리.
- [ ] R3 녹화본을 백업으로 핸드폰에 저장. 프리젠테이션 중 네트워크 나가면 이걸 틀기.

### 리허설 체크 포인트
- [ ] 타이핑 시작 전, wallet badge가 `0x… · xxx.xx USDC · LIVE(or DEMO)` 로 정상 렌더
- [ ] Flock 응답이 3초 내 온다
- [ ] 3개 QUOTE 카드 모두 뜬다 (1개 NO_MATCH면 "나머지 두 명만 보여드리겠습니다")
- [ ] Buy 클릭 후 모달의 4단계가 순차적으로 체크됨
- [ ] Shopify 패널에서 주문 카드가 **파란 flash 애니메이션**으로 등장
- [ ] 4개 chip (paid/email/inventory/label) 모두 초록으로 변경
- [ ] 상태가 Processing → In Transit으로 바뀜
- [ ] "view email →" 클릭 시 이메일 드로어 슬라이드인
- [ ] BaseScan 링크 hover → 주소 확인 가능

---

## 16:30 — 16:50 (녹화)

- [ ] 앱을 재시작해서 깨끗한 상태로 (`pnpm dev` 재실행)
- [ ] QuickTime / OBS 전체 화면 녹화
- [ ] 75~90초 내 **1-take** 성공할 때까지 다시. 3회 이내 성공 못하면 마지막 한 번 편집 OK.
- [ ] Loom / YouTube (unlisted) 업로드. URL 복사.

---

## 16:50 — 17:00 (제출)

- [ ] GitHub 레포 public 전환 — `.env` 커밋 안 됐는지 재확인 (`git log --all --source -- .env`)
- [ ] README.md 최상단에 Loom 영상 링크 추가
- [ ] 데모 URL이 있으면 Vercel (없으면 로컬) 링크
- [ ] 제출 폼에:
  - 팀명: DFlow
  - 프로젝트: StyleAgent
  - GitHub: (public URL)
  - Video: (Loom URL)
  - Deployed: (optional)
  - Stack: Flock · Virtuals ACP · x402 · Coinbase AgentKit · Base Sepolia · Next.js
  - Sample tx: (BaseScan URL from R3)

---

## 🚨 Absolute red lines

| Never do | Why |
|---|---|
| 메인넷 전환 | 지갑 털리면 사고 |
| `.env` 커밋 | 해커톤 끝나고 키 털림 |
| 90초 넘게 발표 | 심사위원 집중 끊김 |
| "아직 이건 구현 안 됐는데요" | 구현 안 된 건 언급 자체 금지 |
| 라이브 데모만 의존 | 무조건 녹화본 백업 필수 |

---

## ☀️ 발표 직전 심호흡

- [ ] 손 흔들고 허리 폄
- [ ] 마이크 음량 체크
- [ ] 노트북 볼륨 15~20% (효과음 너무 크면 저급해 보임)
- [ ] 침 한 번 삼키고 시작

**Good luck, DFlow.**
