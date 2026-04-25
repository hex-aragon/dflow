/**
 * POST /api/faucet
 * body: { address: "0x…", token?: "usdc" | "eth" }
 *
 * Calls Coinbase CDP `evm.requestFaucet` to send 1 USDC (or 0.0001 ETH) on
 * Base Sepolia to the given address. Limited to 10 claims per 24h per token
 * by CDP. We persist no state — the user can retry as soon as CDP allows.
 */

import { NextRequest, NextResponse } from "next/server";
import { CdpClient } from "@coinbase/cdp-sdk";
import { corsHeaders } from "@styleagent/shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

let cached: CdpClient | null = null;
function getClient(): CdpClient | null {
  if (cached) return cached;
  const apiKeyId = process.env.CDP_API_KEY_ID;
  const apiKeySecret = process.env.CDP_API_KEY_SECRET;
  if (!apiKeyId || !apiKeySecret) return null;
  // CDP_API_KEY_SECRET in .env is stored as a JSON-escaped string with \n —
  // unescape so the underlying PEM parser is happy.
  const normalizedSecret = apiKeySecret.replace(/\\n/g, "\n");
  cached = new CdpClient({ apiKeyId, apiKeySecret: normalizedSecret });
  return cached;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const address: string | undefined = body.address;
  const token: "eth" | "usdc" = body.token === "eth" ? "eth" : "usdc";
  if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address)) {
    return NextResponse.json(
      { error: "address required (0x…)" },
      { status: 400, headers: corsHeaders() },
    );
  }
  const client = getClient();
  if (!client) {
    return NextResponse.json(
      { error: "CDP_API_KEY_ID/SECRET not configured on server" },
      { status: 500, headers: corsHeaders() },
    );
  }
  try {
    const res = await client.evm.requestFaucet({
      address,
      network: "base-sepolia",
      token,
    });
    return NextResponse.json(
      {
        ok: true,
        token,
        amount: token === "usdc" ? 1 : 0.0001,
        tx_hash: res.transactionHash,
        explorer_url: `https://sepolia.basescan.org/tx/${res.transactionHash}`,
      },
      { headers: corsHeaders() },
    );
  } catch (err) {
    const msg = (err as Error).message ?? String(err);
    return NextResponse.json(
      { error: msg },
      { status: 502, headers: corsHeaders() },
    );
  }
}
