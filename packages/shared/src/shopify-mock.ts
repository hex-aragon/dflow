/**
 * Shopify-shaped order pipeline used purely for demo theatre.
 * Real payment hashes feed in; a cascade of lifecycle events fires on an
 * event emitter so the UI can render a credible "seller admin" waterfall.
 */

import { EventEmitter } from "node:events";
import { nanoid } from "nanoid";
import { createShopifyOrder, isShopifyConfigured } from "./shopify-admin";

export interface ShopifyOrderInput {
  sku: string;
  title: string;
  image_url: string;
  price_usdc: number;
  size: string;
  tx_hash: string;
  explorer_url: string;
  buyer_wallet: string;
}

export interface ShopifyOrder extends ShopifyOrderInput {
  order_id: string;
  order_number: number;
  status: "Processing" | "In Transit" | "Delivered";
  ems_tracking: string;
  created_at: string;
  buyer_email_mask: string;
  /** Set when the order was actually written to a real Shopify store. */
  order_admin_url?: string;
  source: "shopify" | "mock";
}

class ShopifyEventBus extends EventEmitter {}

declare global {
  // eslint-disable-next-line no-var
  var __shopify_events__: ShopifyEventBus | undefined;
  // eslint-disable-next-line no-var
  var __shopify_order_counter__: number | undefined;
  // eslint-disable-next-line no-var
  var __shopify_order_log__: ShopifyOrder[] | undefined;
}

// Reuse across Next.js HMR reloads so SSE subscribers and the producer share state.
export const shopifyEvents: ShopifyEventBus =
  globalThis.__shopify_events__ ?? (globalThis.__shopify_events__ = new ShopifyEventBus());
shopifyEvents.setMaxListeners(50);

if (globalThis.__shopify_order_counter__ === undefined) {
  globalThis.__shopify_order_counter__ = 1041;
}
if (globalThis.__shopify_order_log__ === undefined) {
  globalThis.__shopify_order_log__ = [];
}

function koreaPostTracking(): string {
  const digits = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10)).join("");
  return `EE${digits}KR`;
}

export function listRecentOrders(limit = 20): ShopifyOrder[] {
  const log = globalThis.__shopify_order_log__ ?? [];
  return log.slice(-limit).reverse();
}

/**
 * Produce the full cascade: create the order immediately, then emit follow-up
 * lifecycle events on a schedule. Returns the `ShopifyOrder` right away.
 */
export async function createOrderAfterPayment(input: ShopifyOrderInput): Promise<ShopifyOrder> {
  globalThis.__shopify_order_counter__! += 1;

  // Try the real Shopify Admin API first; degrade to a synthetic order if the
  // call fails (or env vars are missing). Either way we keep the SSE cascade
  // intact so the UI stays consistent.
  let realOrderId: string | undefined;
  let realOrderNumber: number | undefined;
  let realAdminUrl: string | undefined;
  let realEmailSent = false;
  let usedRealApi = false;
  if (isShopifyConfigured()) {
    try {
      const real = await createShopifyOrder({
        title: input.title,
        sku: input.sku,
        size: input.size,
        price_usdc: input.price_usdc,
        tx_hash: input.tx_hash,
        explorer_url: input.explorer_url,
        buyer_wallet: input.buyer_wallet,
      });
      realOrderId = `shopify_${real.order_id}`;
      realOrderNumber = real.order_number;
      realAdminUrl = real.order_admin_url;
      realEmailSent = real.email_sent;
      usedRealApi = true;
    } catch (err) {
      console.warn("[shopify] real API failed, falling back to mock:", (err as Error).message);
    }
  }

  const order: ShopifyOrder = {
    ...input,
    order_id: realOrderId ?? `ord_${nanoid(8)}`,
    order_number: realOrderNumber ?? globalThis.__shopify_order_counter__!,
    status: "Processing",
    ems_tracking: koreaPostTracking(),
    created_at: new Date().toISOString(),
    buyer_email_mask: `${input.buyer_wallet.slice(0, 6)}…@wallet.base`,
    order_admin_url: realAdminUrl,
    source: usedRealApi ? "shopify" : "mock",
  };

  globalThis.__shopify_order_log__!.push(order);
  shopifyEvents.emit("order:created", order);

  // Cascade — tuned so judges actually see each beat land.
  setTimeout(
    () =>
      shopifyEvents.emit("email:sent", {
        order_id: order.order_id,
        to: order.buyer_email_mask,
        subject: `Order #${order.order_number} confirmed · StyleAgent × DDM`,
        at: new Date().toISOString(),
        real: usedRealApi && realEmailSent,
      }),
    800,
  );

  setTimeout(
    () =>
      shopifyEvents.emit("inventory:decremented", {
        order_id: order.order_id,
        sku: input.sku,
        decrement: 1,
        at: new Date().toISOString(),
      }),
    1200,
  );

  setTimeout(
    () =>
      shopifyEvents.emit("shipping:label_created", {
        order_id: order.order_id,
        carrier: "Korea Post EMS",
        tracking: order.ems_tracking,
        tracking_url: `https://trace.epost.go.kr/xtts/servlet/kpl.tts.common.svl.SttgPkgSvl?target_command=tts.ems.EmsTrace&POST_CODE=${order.ems_tracking}`,
        at: new Date().toISOString(),
      }),
    2000,
  );

  setTimeout(() => {
    order.status = "In Transit";
    shopifyEvents.emit("order:in_transit", {
      order_id: order.order_id,
      status: order.status,
      at: new Date().toISOString(),
    });
  }, 3500);

  return order;
}

/**
 * Plain HTML email preview that the UI can drop straight into an iframe srcdoc.
 */
export function renderConfirmationEmailHtml(order: ShopifyOrder): string {
  return `<!doctype html>
<html><head><meta charset="utf-8"/><title>Order #${order.order_number}</title>
<style>
  body { font-family: -apple-system, Segoe UI, sans-serif; background: #f6f6f7; margin: 0; padding: 24px; color: #202223; }
  .card { max-width: 520px; margin: 0 auto; background: white; border-radius: 10px; overflow: hidden; border: 1px solid #e5e7eb; }
  .hdr { background: #111827; color: white; padding: 18px 20px; font-size: 18px; }
  .hdr b { color: #95BF47; }
  .body { padding: 20px; font-size: 14px; line-height: 1.6; }
  .row { display: flex; gap: 14px; align-items: center; margin: 14px 0; padding: 14px; border: 1px solid #eee; border-radius: 8px; }
  .row img { width: 64px; height: 84px; object-fit: cover; border-radius: 6px; background:#ddd }
  .meta { color: #6b7280; font-size: 12px; }
  .chip { display:inline-block; background:#ecfdf5; color:#065f46; font-size:11px; padding:2px 8px; border-radius:999px; border:1px solid #a7f3d0 }
  a { color: #0052FF; text-decoration: none; }
  hr { border: 0; border-top: 1px dashed #e5e7eb; margin: 18px 0; }
</style></head><body>
<div class="card">
  <div class="hdr"><b>StyleAgent</b> × DDM — Order confirmed</div>
  <div class="body">
    <p>Hi ${order.buyer_email_mask},</p>
    <p>Your order <b>#${order.order_number}</b> has been received. <span class="chip">Paid in USDC on Base</span></p>
    <div class="row">
      <img src="${order.image_url}" alt=""/>
      <div>
        <div><b>${order.title}</b></div>
        <div class="meta">SKU ${order.sku} · Size ${order.size} · ${order.price_usdc.toFixed(2)} USDC</div>
      </div>
    </div>
    <hr/>
    <p><b>Payment</b><br/>
      <a href="${order.explorer_url}">${order.tx_hash.slice(0, 14)}…${order.tx_hash.slice(-10)}</a> (Base Sepolia)</p>
    <p><b>Shipping</b><br/>
      Korea Post EMS · Tracking <b>${order.ems_tracking}</b><br/>
      ETA 5 business days</p>
    <hr/>
    <p class="meta">This order was negotiated and paid for by your StyleAgent. No cards, no borders.</p>
  </div>
</div>
</body></html>`;
}
