/**
 * The moment that sells the demo.
 *
 * POST /api/accept with { quote_id } does the full settlement in one SSE
 * stream so the UI can play the theatre:
 *
 *   status → payment_initiated → x402_challenge → payment_confirmed
 *          → order_sent → order_created → final
 */

import { NextRequest } from "next/server";
import {
  createSSEStream,
  sseHeaders,
  executePayment,
  getBuyerWallet,
  parse402Response,
  recordInteraction,
  getAgentReputation,
  isReputationEnabled,
  generateStyleBrief,
  newAcpEnvelope,
  acpHeaders,
  type OrderRequest,
  type OrderReceipt,
} from "@styleagent/shared";
import { getQuote } from "@/lib/quotes-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const { quote_id } = (await req.json().catch(() => ({}))) as { quote_id?: string };
  const { stream, send, close } = createSSEStream();

  (async () => {
    try {
      if (!quote_id) {
        send("error", { message: "quote_id is required" });
        close();
        return;
      }
      const stored = getQuote(quote_id);
      if (!stored) {
        send("error", { message: `quote ${quote_id} expired or unknown` });
        close();
        return;
      }
      const { quote, seller_endpoint, seller_wallet } = stored;
      send("status", { step: "accept_received", quote_id });

      const wallet = await getBuyerWallet();
      const buyerAddress = wallet.getAddress();

      // ---- Step 1: POST /api/order (no payment yet) → expect 402 ----------
      const orderBody: OrderRequest = {
        quote_id: quote.quote_id,
        sku: quote.sku,
        title: quote.title,
        image_url: quote.image_url,
        size: quote.size,
        buyer_wallet: buyerAddress,
        amount_usdc: quote.price_usdc,
      };
      const orderUrl = `${seller_endpoint.replace(/\/$/, "")}/api/order`;
      const sellerAgentId = quote.seller_agent_id;
      send("order_sent", { url: orderUrl, body: orderBody, seller_agent_id: sellerAgentId });

      const orderEnv = newAcpEnvelope({
        conversationId: stored.quote.rfq_id ?? quote_id,
        senderAgent: "buyer-styleagent-001",
        receiverAgent: sellerAgentId,
        messageType: "ORDER",
      });
      const first = await fetch(orderUrl, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-seller-id": sellerAgentId,
          ...acpHeaders(orderEnv),
        },
        body: JSON.stringify(orderBody),
      });

      if (first.status !== 402) {
        send("error", { message: `seller replied ${first.status}, expected 402` });
        close();
        return;
      }
      const challenge = parse402Response(first);
      if (!challenge) {
        send("error", { message: "malformed 402 response" });
        close();
        return;
      }
      send("x402_challenge", {
        amount_usdc: challenge.amount_usdc,
        pay_to: challenge.pay_to,
        nonce: challenge.nonce,
        resource: challenge.resource,
      });

      // ---- Step 2: actual on-chain USDC transfer --------------------------
      send("payment_initiated", {
        from: buyerAddress,
        to: challenge.pay_to,
        amount_usdc: challenge.amount_usdc,
        mode: wallet.mode,
      });

      const recipient =
        seller_wallet && /^0x[a-fA-F0-9]{40}$/.test(seller_wallet)
          ? seller_wallet
          : challenge.pay_to;

      let payment;
      try {
        payment = await executePayment(wallet, recipient, challenge.amount_usdc);
      } catch (err) {
        send("error", { step: "settlement", message: (err as Error).message });
        close();
        return;
      }

      send("payment_confirmed", {
        tx_hash: payment.tx_hash,
        explorer_url: payment.explorer_url,
        block_number: payment.block_number,
        amount_usdc: payment.amount_usdc,
        from: payment.from,
        to: payment.to,
        mode: payment.mode,
        confirmed_at: payment.confirmed_at,
      });

      // ---- Step 3: retry the order with payment proof --------------------
      const orderRetryEnv = newAcpEnvelope({
        conversationId: stored.quote.rfq_id ?? quote_id,
        senderAgent: "buyer-styleagent-001",
        receiverAgent: sellerAgentId,
        messageType: "ORDER",
      });
      const retried = await fetch(orderUrl, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-seller-id": sellerAgentId,
          "x-payment-tx": payment.tx_hash,
          "x-payment-nonce": challenge.nonce,
          ...acpHeaders(orderRetryEnv),
        },
        body: JSON.stringify({
          ...orderBody,
          tx_hash: payment.tx_hash,
          explorer_url: payment.explorer_url,
        }),
      });

      if (!retried.ok) {
        send("error", { step: "order_retry", message: `seller ${retried.status}` });
        close();
        return;
      }
      const retriedJson = (await retried.json()) as {
        receipt: OrderReceipt;
        explorer_url: string;
        tx_hash: string;
      };
      send("order_created", retriedJson.receipt);

      // ---- Step 4: ERC-8004 reputation record (best-effort) -----------------
      let reputation_record: Awaited<ReturnType<typeof recordInteraction>> = null;
      let reputation_after: Awaited<ReturnType<typeof getAgentReputation>> = null;
      if (isReputationEnabled() && payment.mode === "eoa") {
        send("reputation_recording", { seller_agent_wallet: recipient });
        try {
          reputation_record = await recordInteraction(
            wallet,
            recipient,
            payment.amount_usdc,
            payment.tx_hash,
          );
          if (reputation_record) {
            send("reputation_recorded", reputation_record);
            // Force the read at the exact block we wrote in so stale RPC
            // replicas can't return pre-write state.
            reputation_after = await getAgentReputation(wallet, recipient, {
              minBlock: reputation_record.block_number
                ? BigInt(reputation_record.block_number)
                : undefined,
              retries: 3,
            });
            if (reputation_after) send("reputation_updated", reputation_after);
          }
        } catch (err) {
          send("reputation_failed", { message: (err as Error).message });
        }
      }

      // ---- Step 5: LLM style brief (best-effort, language-aware) ----------
      const lang: "ko" | "en" =
        ((quote as { intent?: { language?: "ko" | "en" } }).intent?.language) ||
        (typeof navigator !== "undefined" ? "en" : "en");
      send("status", { step: "generating_style_brief" });
      const styleBrief = await generateStyleBrief({
        productTitle: quote.title,
        productTags: [],
        language: lang,
      }).catch(() => null);
      if (styleBrief) send("style_brief", { text: styleBrief, language: lang });

      send("final", {
        ok: true,
        quote,
        payment,
        receipt: retriedJson.receipt,
        seller_endpoint,
        email_preview_url: `${seller_endpoint}/api/order/${retriedJson.receipt.order_id}/email`,
        reputation_record,
        reputation_after,
        style_brief: styleBrief,
      });
      close();
    } catch (err) {
      send("error", { message: (err as Error).message });
      close();
    }
  })();

  return new Response(stream, { headers: sseHeaders });
}
