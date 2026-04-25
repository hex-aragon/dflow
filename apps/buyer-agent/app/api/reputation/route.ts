/**
 * GET /api/reputation?agent=0x…
 * Reads ERC-8004-style reputation for the given seller agent address
 * from the on-chain ReputationRegistry on Base Sepolia.
 */

import { NextRequest, NextResponse } from "next/server";
import {
  corsHeaders,
  getAgentReputation,
  getBuyerWallet,
  isReputationEnabled,
} from "@styleagent/shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

export async function GET(req: NextRequest) {
  const agent = req.nextUrl.searchParams.get("agent");
  if (!agent || !/^0x[a-fA-F0-9]{40}$/.test(agent)) {
    return NextResponse.json(
      { error: "agent query param required (0x… address)" },
      { status: 400, headers: corsHeaders() },
    );
  }
  if (!isReputationEnabled()) {
    return NextResponse.json(
      { enabled: false, reason: "REPUTATION_REGISTRY_ADDRESS not set" },
      { headers: corsHeaders() },
    );
  }
  const wallet = await getBuyerWallet();
  const rep = await getAgentReputation(wallet, agent);
  return NextResponse.json(
    { enabled: true, reputation: rep },
    { headers: corsHeaders() },
  );
}
