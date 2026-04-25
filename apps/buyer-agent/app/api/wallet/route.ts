import { NextResponse } from "next/server";
import { corsHeaders } from "@styleagent/shared";
import { getBuyerWallet, getWalletInfo } from "@styleagent/shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

export async function GET() {
  try {
    const wallet = await getBuyerWallet();
    const info = await getWalletInfo(wallet);
    return NextResponse.json(info, { headers: corsHeaders() });
  } catch (err) {
    return NextResponse.json(
      { error: "wallet_error", message: (err as Error).message },
      { status: 500, headers: corsHeaders() },
    );
  }
}
