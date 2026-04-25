/**
 * Seller registry. In a full ACP deployment this is `acp.browseAgents({ cluster })`.
 * Here we hardcode three virtual sellers sharing one Next.js seller app port,
 * demultiplexed via the `x-seller-id` header.
 */

export interface SellerRef {
  agent_id: string;
  name: string;
  wallet: string;
  endpoint: string;
}

const SELLER_URL = process.env.SELLER_AGENT_URL ?? "http://localhost:3011";

export const SELLER_REGISTRY: SellerRef[] = [
  {
    agent_id: "seller-ddm-a",
    name: "DDM Vendor A (Migliore)",
    wallet:
      process.env.SELLER_AGENT_WALLET_ADDRESS ??
      "0x1234567890123456789012345678901234567890",
    endpoint: SELLER_URL,
  },
  {
    agent_id: "seller-ddm-b",
    name: "DDM Vendor B (APM Luxe)",
    wallet:
      process.env.SELLER_AGENT_WALLET_ADDRESS_B ??
      process.env.SELLER_AGENT_WALLET_ADDRESS ??
      "0x2345678901234567890123456789012345678901",
    endpoint: process.env.SELLER_AGENT_URL_B ?? SELLER_URL,
  },
  {
    agent_id: "seller-ddm-c",
    name: "DDM Vendor C (Doota)",
    wallet:
      process.env.SELLER_AGENT_WALLET_ADDRESS_C ??
      process.env.SELLER_AGENT_WALLET_ADDRESS ??
      "0x3456789012345678901234567890123456789012",
    endpoint: process.env.SELLER_AGENT_URL_C ?? SELLER_URL,
  },
];

export function getBuyerIdentity() {
  return {
    agent_id: process.env.BUYER_AGENT_ID ?? "buyer-styleagent-001",
    name: "StyleAgent Shopper",
  };
}
