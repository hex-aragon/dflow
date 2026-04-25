import { NextResponse } from "next/server";
import { corsHeaders } from "@styleagent/shared";
import { SELLER_REGISTRY, getBuyerIdentity } from "@/lib/agents";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

export async function GET() {
  return NextResponse.json(
    {
      buyer: getBuyerIdentity(),
      sellers: SELLER_REGISTRY,
      adapter: process.env.ACP_DISABLE === "1" ? "http" : "acp-or-http",
    },
    { headers: corsHeaders() },
  );
}
