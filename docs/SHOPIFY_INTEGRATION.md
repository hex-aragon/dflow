# Shopify 실연결 가이드 (Custom App + Admin API)

> 목표: 결제 직후 실제 Shopify 백오피스에 주문이 떨어지고, 확인 메일이 자동 발송되는 데모.

---

## 1. Partner 계정과 Development Store 만들기

1. https://www.shopify.com/partners 에서 **무료** Partner 계정 가입.
2. Partner Dashboard → **Stores → Add store → Create development store** 클릭.
3. **Store type: "Create a store to test and build"** 선택. 이름·주소 적당히 입력.
4. 스토어 도메인이 만들어집니다. 예: `dflow-styleagent.myshopify.com`. 이걸 메모.

> Development store는 Partner 계정 보유자만 로그인 가능. 결제 처리 X, 무한 사용 가능.

---

## 2. Custom App 만들고 Access Token 발급

스토어 어드민 (`https://<your-store>.myshopify.com/admin`) 접속:

1. **Settings → Apps and sales channels → Develop apps** 클릭.
   - 처음이라면 "Allow custom app development" 토글 활성화 필요 (한 번만).
2. **Create an app** → 이름 `StyleAgent Backend`.
3. 생성된 앱 → **Configuration 탭 → Admin API integration → Configure**:
   - 다음 scope에 체크:
     - `write_products`, `read_products`
     - `write_orders`, `read_orders`
     - `write_draft_orders`, `read_draft_orders`
     - `write_inventory`, `read_inventory`
   - **Save**.
4. **API credentials 탭 → Install app** 클릭.
5. 설치 후 **Admin API access token**이 한 번만 표시됨 (`shpat_…`로 시작).
   👉 **즉시 복사. 새로고침하면 다시 못 봄.**

---

## 3. 더미 상품 등록 (사전에 한 번)

스토어 어드민 **Products → Add product** 로 5~10개 등록. SKU는 우리 카탈로그(`packages/shared/data/products.json`)와 1:1 매핑할 필요 **없음** — 통합 어댑터가 첫 번째 상품을 fallback으로 사용합니다.

---

## 4. .env 설정

루트 `.env`에 추가:

```bash
SHOPIFY_STORE_DOMAIN=dflow-styleagent.myshopify.com   # 'https://' 없이
SHOPIFY_ADMIN_ACCESS_TOKEN=shpat_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SHOPIFY_API_VERSION=2025-01                            # 옵션, 기본값 사용
```

저장한 다음 `pnpm dev` 재시작.

---

## 5. 통합 동작 방식 (코드 변경은 토큰 받은 뒤 진행)

`packages/shared/src/shopify-mock.ts`의 `createOrderAfterPayment()`가 진입점입니다. 이 함수는 다음 단계를 수행하도록 교체됩니다:

1. **Draft Order 생성** — `POST /admin/api/2025-01/draft_orders.json`
   - line item: 우리 quote의 title/sku 매핑 (없으면 임의 product의 first variant 사용)
   - note: x402 tx_hash + BaseScan URL
2. **Complete the draft** — `PUT /admin/api/2025-01/draft_orders/{id}/complete.json?payment_pending=false`
   - manual mark-as-paid 패턴 → 실제 결제 게이트웨이 안 거침
3. **Order email 발송** — `POST /admin/api/2025-01/orders/{id}/send_invoice.json`
4. 결과의 `order.id`, `order.order_number`, fulfillment id를 우리 `OrderReceipt`에 매핑.

기존 SSE 이벤트 시퀀스(`order:created → email:sent → inventory:decremented → shipping:label_created → order:in_transit`)는 **그대로 유지**됩니다 — Shopify 응답에서 fulfillment + tracking까지 받으면 동일 이벤트로 emit합니다.

---

## 6. 토큰 받은 후 알려주세요

`SHOPIFY_STORE_DOMAIN`과 `SHOPIFY_ADMIN_ACCESS_TOKEN`을 .env에 채우고 알려주시면, `shopify-mock.ts`를 실제 Admin API 어댑터로 교체합니다 (mock은 fallback으로 유지). 추정 작업 시간 30~45분.

---

## 7. 트러블슈팅

| 증상 | 원인 | 해결 |
|---|---|---|
| `401 Unauthorized` | 토큰 누락/만료 | 앱 재설치 후 새 토큰 발급 |
| `403 Forbidden` | scope 누락 | Configuration에서 `write_orders` 등 체크 후 reinstall |
| `422 line_items invalid` | variant_id가 store에 없음 | dev store에 product 등록 |
| Email 안 옴 | dev store는 외부 이메일로 invoice 발송 가능 (스토어 셋팅에서 sender 확인) | 본인 이메일을 customer로 사용해 테스트 |
