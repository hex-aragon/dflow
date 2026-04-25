/**
 * x402-gated order intake.
 *
 * Flow:
 *   1. Buyer POSTs JSON body. No payment header → we reply 402 with a challenge.
 *   2. Buyer executes the USDC transfer and retries with x-payment-tx header.
 *   3. We validate the tx_hash shape, fire the Shopify order cascade, and
 *      return the receipt.
 */

import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import {
  OrderRequestSchema,
  createOrderAfterPayment,
  build402Headers,
  corsHeaders,
  type OrderReceipt,
} from "@styleagent/shared";
import { getSellerProfile, DEFAULT_SELLER_ID } from "@/lib/inventory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

function validTxHash(tx: string | null): boolean {
  return Boolean(tx && /^0x[0-9a-fA-F]{64}$/.test(tx));
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const parsed = OrderRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_order", issues: parsed.error.flatten() },
      { status: 400, headers: corsHeaders() },
    );
  }
  const order = parsed.data;
  const paymentTx = req.headers.get("x-payment-tx");
  const nonceHeader = req.headers.get("x-payment-nonce");
  const sellerId = req.headers.get("x-seller-id") ?? DEFAULT_SELLER_ID;
  const profile = getSellerProfile(sellerId);

  // ----- Phase 1: no payment yet → issue 402 challenge ------------------
  if (!paymentTx) {
    const nonce = `nonce_${nanoid(12)}`;
    const challenge = {
      amount_usdc: order.amount_usdc,
      pay_to: profile.wallet,
      nonce,
      resource: `order/${order.quote_id}`,
    };
    return new NextResponse(
      JSON.stringify({
        error: "payment_required",
        challenge,
        message: `Please send ${order.amount_usdc} USDC on Base Sepolia to ${profile.wallet} and retry with x-payment-tx header.`,
      }),
      {
        status: 402,
        headers: {
          ...build402Headers(challenge),
          "content-type": "application/json",
          ...corsHeaders(),
        },
      },
    );
  }

  // ----- Phase 2: payment claimed → verify + fulfil ---------------------
  if (!validTxHash(paymentTx)) {
    return NextResponse.json(
      { error: "bad_tx_hash", got: paymentTx },
      { status: 400, headers: corsHeaders() },
    );
  }

  const explorer_url =
    order.explorer_url ?? `https://sepolia.basescan.org/tx/${paymentTx}`;

  // Fire the Shopify cascade for UI theatre.
  const shopOrder = await createOrderAfterPayment({
    sku: order.sku,
    title: order.title,
    image_url: order.image_url,
    price_usdc: order.amount_usdc,
    size: order.size,
    tx_hash: paymentTx,
    explorer_url,
    buyer_wallet: order.buyer_wallet,
  });

  const receipt: OrderReceipt = {
    order_id: shopOrder.order_id,
    order_number: shopOrder.order_number,
    status: "accepted",
    ems_tracking: shopOrder.ems_tracking,
    estimated_delivery_days: 5,
    confirmation_email_preview_url: `/api/order/${shopOrder.order_id}/email`,
    order_admin_url: shopOrder.order_admin_url,
    source: shopOrder.source,
  };

  return NextResponse.json(
    { receipt, payment_nonce: nonceHeader, tx_hash: paymentTx, explorer_url },
    { headers: corsHeaders() },
  );
}
