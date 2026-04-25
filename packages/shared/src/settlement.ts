/**
 * USDC settlement on Base Sepolia — a thin wrapper over the AgentWallet
 * interface in wallet.ts. Returns BaseScan URLs suitable for rendering as
 * "View on BaseScan" CTAs.
 *
 * x402 helpers are included so the buyer-agent can speak the HTTP-402 pay-
 * and-retry dance with any seller that implements it (the seller-agent in
 * this repo does for /api/order).
 */

import type { AgentWallet } from "./wallet";

export const BASE_SEPOLIA_USDC = "0x036CbD53842c5426634e7929541eC2318f3dCF7e";
export const USDC_DECIMALS = 6;
export const BASESCAN_TX = "https://sepolia.basescan.org/tx/";
export const BASESCAN_ADDR = "https://sepolia.basescan.org/address/";

export interface PaymentResult {
  tx_hash: string;
  explorer_url: string;
  amount_usdc: number;
  from: string;
  to: string;
  confirmed_at: string;
  block_number?: number;
  mode: "live" | "eoa" | "demo";
}

export class InsufficientFundsError extends Error {
  constructor(balance: number, required: number) {
    super(`Insufficient USDC. Balance=${balance}, required=${required}`);
    this.name = "InsufficientFundsError";
  }
}

export async function executePayment(
  wallet: AgentWallet,
  toAddress: string,
  amountUsdc: number,
): Promise<PaymentResult> {
  if (amountUsdc <= 0) throw new Error("Amount must be positive");
  if (!/^0x[a-fA-F0-9]{40}$/.test(toAddress)) {
    throw new Error(`Invalid recipient address: ${toAddress}`);
  }

  const balance = await wallet.getUsdcBalance();
  if (balance < amountUsdc) {
    throw new InsufficientFundsError(balance, amountUsdc);
  }

  const result = await wallet.transferUsdc(toAddress, amountUsdc);
  return {
    tx_hash: result.tx_hash,
    explorer_url: BASESCAN_TX + result.tx_hash,
    amount_usdc: amountUsdc,
    from: wallet.getAddress(),
    to: toAddress,
    confirmed_at: new Date().toISOString(),
    block_number: result.block_number,
    mode: wallet.mode,
  };
}

// ---- x402 primitives ------------------------------------------------------

export interface X402Challenge {
  amount_usdc: number;
  pay_to: string;
  nonce: string;
  resource: string;
}

export function build402Headers(c: X402Challenge): Record<string, string> {
  return {
    "x-payment-amount": String(c.amount_usdc),
    "x-payment-recipient": c.pay_to,
    "x-payment-nonce": c.nonce,
    "x-payment-resource": c.resource,
    "x-payment-asset": "USDC",
    "x-payment-network": "base-sepolia",
  };
}

export function parse402Response(res: Response): X402Challenge | null {
  if (res.status !== 402) return null;
  const amount = Number(res.headers.get("x-payment-amount") ?? "0");
  const payTo = res.headers.get("x-payment-recipient") ?? "";
  const nonce = res.headers.get("x-payment-nonce") ?? "";
  const resource = res.headers.get("x-payment-resource") ?? "";
  if (!amount || !payTo) return null;
  return { amount_usdc: amount, pay_to: payTo, nonce, resource };
}

export async function payAndRetry<T>(
  url: string,
  body: unknown,
  wallet: AgentWallet,
): Promise<{ data: T; payment: PaymentResult | null }> {
  const init: RequestInit = {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  };
  const first = await fetch(url, init);
  if (first.status === 200) {
    return { data: (await first.json()) as T, payment: null };
  }
  const challenge = parse402Response(first);
  if (!challenge) {
    throw new Error(`Unexpected status ${first.status}: ${await first.text().catch(() => "")}`);
  }

  const payment = await executePayment(wallet, challenge.pay_to, challenge.amount_usdc);

  const retried = await fetch(url, {
    ...init,
    headers: {
      ...(init.headers as Record<string, string>),
      "x-payment-tx": payment.tx_hash,
      "x-payment-nonce": challenge.nonce,
    },
  });
  if (!retried.ok) throw new Error(`Retry after payment failed: ${retried.status}`);
  return { data: (await retried.json()) as T, payment };
}
