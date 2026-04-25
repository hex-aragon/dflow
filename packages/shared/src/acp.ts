/**
 * Dual-mode Agent-to-Agent transport.
 * Primary: Virtuals ACP SDK (@virtuals-protocol/acp-node, sandbox).
 * Fallback: local HTTP RFQ broadcast to a hardcoded seller list.
 */

import { nanoid } from "nanoid";
import type { Intent, Quote, QuoteResponse, RFQ } from "./types";

// ---- ACP message envelope --------------------------------------------------
// Even when not running against the Virtuals ACP sandbox, every buyer↔seller
// HTTP call is wrapped in ACP-compatible envelope headers so that messages on
// the wire are introspectable and replayable into a real ACP transport later.

export const ACP_VERSION = "1.0";
export type AcpMessageType =
  | "RFQ"
  | "QUOTE"
  | "NO_MATCH"
  | "NEGOTIATE"
  | "COUNTER"
  | "ORDER"
  | "RECEIPT";

export interface AcpEnvelope {
  message_id: string;
  conversation_id: string;
  sender_agent: string;
  receiver_agent: string;
  message_type: AcpMessageType;
  acp_version: string;
  acp_env: string;
}

export function acpHeaders(env: AcpEnvelope): Record<string, string> {
  return {
    "x-acp-version": env.acp_version,
    "x-acp-env": env.acp_env,
    "x-acp-message-id": env.message_id,
    "x-acp-conversation-id": env.conversation_id,
    "x-acp-sender-agent": env.sender_agent,
    "x-acp-receiver-agent": env.receiver_agent,
    "x-acp-message-type": env.message_type,
  };
}

export function newAcpEnvelope(opts: {
  conversationId?: string;
  senderAgent: string;
  receiverAgent: string;
  messageType: AcpMessageType;
}): AcpEnvelope {
  return {
    message_id: `acp_${nanoid(12)}`,
    conversation_id: opts.conversationId ?? `conv_${nanoid(10)}`,
    sender_agent: opts.senderAgent,
    receiver_agent: opts.receiverAgent,
    message_type: opts.messageType,
    acp_version: ACP_VERSION,
    acp_env: process.env.ACP_ENV ?? "sandbox-fallback",
  };
}

export function readAcpEnvelopeFromHeaders(h: Headers): AcpEnvelope | null {
  const message_id = h.get("x-acp-message-id");
  const conversation_id = h.get("x-acp-conversation-id");
  const sender_agent = h.get("x-acp-sender-agent");
  const receiver_agent = h.get("x-acp-receiver-agent");
  const message_type = h.get("x-acp-message-type") as AcpMessageType | null;
  if (!message_id || !sender_agent || !receiver_agent || !message_type) return null;
  return {
    message_id,
    conversation_id: conversation_id ?? message_id,
    sender_agent,
    receiver_agent,
    message_type,
    acp_version: h.get("x-acp-version") ?? ACP_VERSION,
    acp_env: h.get("x-acp-env") ?? "sandbox-fallback",
  };
}

export interface SellerRef {
  agent_id: string;
  name: string;
  wallet: string;
  endpoint: string;
}

export interface A2AAdapter {
  mode: "acp" | "http";
  findSellers(intent: Intent): Promise<SellerRef[]>;
  sendRFQ(seller: SellerRef, rfq: RFQ): Promise<QuoteResponse>;
}

// ---- HTTP fallback ---------------------------------------------------------

const FALLBACK_SELLERS: SellerRef[] = [
  {
    agent_id: "seller-ddm-a",
    name: "DDM Vendor A (Migliore)",
    wallet: process.env.SELLER_AGENT_WALLET_ADDRESS ?? "0x000000000000000000000000000000000000dEaD",
    endpoint: process.env.SELLER_AGENT_URL ?? "http://localhost:3011",
  },
  {
    agent_id: "seller-ddm-b",
    name: "DDM Vendor B (Apm Luxe)",
    wallet: process.env.SELLER_AGENT_WALLET_ADDRESS_B ?? process.env.SELLER_AGENT_WALLET_ADDRESS ?? "0x000000000000000000000000000000000000dEaD",
    endpoint: process.env.SELLER_AGENT_URL_B ?? process.env.SELLER_AGENT_URL ?? "http://localhost:3011",
  },
  {
    agent_id: "seller-ddm-c",
    name: "DDM Vendor C (Doota)",
    wallet: process.env.SELLER_AGENT_WALLET_ADDRESS_C ?? process.env.SELLER_AGENT_WALLET_ADDRESS ?? "0x000000000000000000000000000000000000dEaD",
    endpoint: process.env.SELLER_AGENT_URL_C ?? process.env.SELLER_AGENT_URL ?? "http://localhost:3011",
  },
];

const httpAdapter: A2AAdapter = {
  mode: "http",
  async findSellers() {
    return FALLBACK_SELLERS;
  },
  async sendRFQ(seller, rfq) {
    const url = `${seller.endpoint.replace(/\/$/, "")}/api/rfq`;
    const env = newAcpEnvelope({
      conversationId: rfq.rfq_id,
      senderAgent: rfq.buyer_agent_id,
      receiverAgent: seller.agent_id,
      messageType: "RFQ",
    });
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-seller-id": seller.agent_id,
        ...acpHeaders(env),
      },
      body: JSON.stringify(rfq),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      return {
        type: "NO_MATCH",
        no_match: { rfq_id: rfq.rfq_id, seller_agent_id: seller.agent_id, reason: `HTTP ${res.status}` },
      };
    }
    return (await res.json()) as QuoteResponse;
  },
};

// ---- ACP adapter (lazy, never throws at import) -----------------------------

let acpAdapterCached: A2AAdapter | null = null;

async function tryAcpAdapter(): Promise<A2AAdapter | null> {
  if (process.env.ACP_DISABLE === "1") return null;
  if (!process.env.WHITELISTED_WALLET_PRIVATE_KEY || !process.env.BUYER_ENTITY_ID) return null;
  try {
    // @ts-ignore — optional peer; may not be installed
    const mod = (await import(/* webpackIgnore: true */ "@virtuals-protocol/acp-node").catch(() => null)) as
      | { default?: unknown; VirtualsACP?: unknown; AcpClient?: unknown }
      | null;
    if (!mod) return null;
    const Ctor: any = (mod as any).VirtualsACP ?? (mod as any).AcpClient ?? (mod as any).default;
    if (!Ctor) return null;

    const client = new Ctor({
      acpEnv: process.env.ACP_ENV ?? "sandbox",
      walletPrivateKey: process.env.WHITELISTED_WALLET_PRIVATE_KEY,
      buyerEntityId: process.env.BUYER_ENTITY_ID,
      buyerAgentWalletAddress: process.env.BUYER_AGENT_WALLET_ADDRESS,
    });

    return {
      mode: "acp",
      async findSellers(intent) {
        const agents = await client.browseAgents?.({ cluster: "commerce", query: intent.category });
        if (!Array.isArray(agents) || agents.length === 0) return [];
        return agents.slice(0, 3).map((a: any, idx: number) => ({
          agent_id: a.id ?? a.entityId ?? `acp-${idx}`,
          name: a.name ?? `ACP Seller ${idx + 1}`,
          wallet: a.walletAddress ?? a.wallet ?? "",
          endpoint: a.endpoint ?? "acp://virtuals",
        }));
      },
      async sendRFQ(seller, rfq) {
        const job = await client.initiateJob?.({
          sellerAgentId: seller.agent_id,
          payload: rfq,
        });
        const delivery = await client.awaitDelivery?.(job.id ?? job.jobId, { timeoutMs: 7000 });
        if (!delivery || !delivery.deliverable) {
          return {
            type: "NO_MATCH",
            no_match: { rfq_id: rfq.rfq_id, seller_agent_id: seller.agent_id, reason: "no deliverable" },
          };
        }
        return delivery.deliverable as QuoteResponse;
      },
    };
  } catch {
    return null;
  }
}

export async function getAdapter(): Promise<A2AAdapter> {
  if (acpAdapterCached) return acpAdapterCached;
  const acp = await tryAcpAdapter();
  acpAdapterCached = acp ?? httpAdapter;
  return acpAdapterCached;
}

export function newRFQ(params: { buyerAgentId: string; buyerWallet: string; intent: Intent }): RFQ {
  return {
    rfq_id: `rfq_${nanoid(10)}`,
    buyer_agent_id: params.buyerAgentId,
    buyer_wallet: params.buyerWallet,
    intent: params.intent,
    created_at: new Date().toISOString(),
  };
}

export async function broadcastRFQ(
  adapter: A2AAdapter,
  sellers: SellerRef[],
  rfq: RFQ,
): Promise<{ seller: SellerRef; response: QuoteResponse; latency_ms: number }[]> {
  return Promise.all(
    sellers.map(async (seller) => {
      const started = Date.now();
      try {
        const response = await adapter.sendRFQ(seller, rfq);
        return { seller, response, latency_ms: Date.now() - started };
      } catch (e) {
        return {
          seller,
          response: {
            type: "NO_MATCH",
            no_match: {
              rfq_id: rfq.rfq_id,
              seller_agent_id: seller.agent_id,
              reason: e instanceof Error ? e.message : "unknown error",
            },
          } as QuoteResponse,
          latency_ms: Date.now() - started,
        };
      }
    }),
  );
}
