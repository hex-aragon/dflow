import products from "@styleagent/shared/data/products.json";
import type { Product, Intent, Quote, SellerPersona } from "@styleagent/shared";
import { nanoid } from "nanoid";

export interface SellerProfile {
  seller_id: string;
  name: string;
  wallet: string;
  discount_bp: number; // basis points off retail
  base_ship_days: number;
  hash_salt: string; // alters which SKUs this seller "carries"
  persona: SellerPersona;
  /** Floor discount (bp) the seller will refuse to go below in negotiation. */
  negotiation_floor_bp: number;
  /** ISO-3166-1 alpha-2. */
  origin_country: string;
  origin_country_flag: string;
  /** Customs/import duty rate when shipping to KR, in basis points (e.g. 800 = 8%). */
  customs_rate_bp: number;
  /** Flat shipping fee (USDC) to KR — already scaled with PRICE_USDC_SCALE. */
  shipping_fee_usdc: number;
}

/**
 * Single seller-agent process multiplexes 3 virtual sellers, keyed by the
 * `x-seller-id` header. Each has its own catalogue, pricing, and wallet.
 */
export const SELLER_PROFILES: Record<string, SellerProfile> = {
  "seller-ddm-a": {
    seller_id: "seller-ddm-a",
    name: "Brooklyn Threads (US)",
    wallet: process.env.SELLER_AGENT_WALLET_ADDRESS ?? "0x1234567890123456789012345678901234567890",
    discount_bp: 0,
    base_ship_days: 5, // overseas shipping
    hash_salt: "alpha",
    persona: "aggressive",
    negotiation_floor_bp: 1000,
    origin_country: "US",
    origin_country_flag: "🇺🇸",
    customs_rate_bp: 800, // 8% duty US → KR
    shipping_fee_usdc: 0.0008, // ~$8 retail, scaled
  },
  "seller-ddm-b": {
    seller_id: "seller-ddm-b",
    name: "Harajuku Atelier (JP)",
    wallet: process.env.SELLER_AGENT_WALLET_ADDRESS_B ?? "0x2345678901234567890123456789012345678901",
    discount_bp: 500,
    base_ship_days: 3,
    hash_salt: "bravo",
    persona: "warm",
    negotiation_floor_bp: 500,
    origin_country: "JP",
    origin_country_flag: "🇯🇵",
    customs_rate_bp: 500, // 5% duty JP → KR (FTA-favoured)
    shipping_fee_usdc: 0.0005, // ~$5 retail, scaled
  },
  "seller-ddm-c": {
    seller_id: "seller-ddm-c",
    name: "Le Marais Boutique (FR)",
    wallet: process.env.SELLER_AGENT_WALLET_ADDRESS_C ?? "0x3456789012345678901234567890123456789012",
    discount_bp: 800,
    base_ship_days: 7,
    hash_salt: "charlie",
    persona: "luxury",
    negotiation_floor_bp: 200,
    origin_country: "FR",
    origin_country_flag: "🇫🇷",
    customs_rate_bp: 1000, // 10% duty FR → KR
    shipping_fee_usdc: 0.0012, // ~$12 retail, scaled
  },
};

export const DEFAULT_SELLER_ID = process.env.SELLER_ID ?? "seller-ddm-a";
export const SELLER_ID = DEFAULT_SELLER_ID;
export const SELLER_NAME =
  SELLER_PROFILES[DEFAULT_SELLER_ID]?.name ?? process.env.SELLER_NAME ?? "DDM Vendor";
export const SELLER_WALLET =
  SELLER_PROFILES[DEFAULT_SELLER_ID]?.wallet ?? "0x0000000000000000000000000000000000000000";

export function getSellerProfile(sellerId?: string | null): SellerProfile {
  if (sellerId && SELLER_PROFILES[sellerId]) return SELLER_PROFILES[sellerId];
  return SELLER_PROFILES[DEFAULT_SELLER_ID] ?? SELLER_PROFILES["seller-ddm-a"]!;
}

function stableHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return h;
}

export function getMyProducts(sellerId?: string | null): Product[] {
  const profile = getSellerProfile(sellerId);
  // Each seller carries a different ~35% subset of the catalogue.
  const subset = (products as Product[]).filter(
    (p) => stableHash(`${p.sku}|${profile.hash_salt}`) % 100 < 35,
  );
  return subset.length > 0 ? subset : (products as Product[]).slice(0, 12);
}

export function findBySku(sku: string): Product | null {
  return (products as Product[]).find((p) => p.sku === sku) ?? null;
}

export function findBestMatch(intent: Intent, sellerId?: string | null): Product | null {
  // When PRICE_USDC_SCALE shrinks quote prices, also shrink the budget gate
  // so user "under $40" still matches normally-priced inventory.
  const scale = Number(process.env.PRICE_USDC_SCALE ?? "1");
  const effectiveBudget = intent.budget_usdc / Math.max(scale, 1e-9);
  const pool = getMyProducts(sellerId).filter(
    (p) =>
      (intent.category === "unknown" || p.category === intent.category) &&
      p.stock > 0 &&
      p.price_retail_usdc <= effectiveBudget * 1.3,
  );
  if (pool.length === 0) return null;

  const wanted = new Set(intent.style_tags.map((t) => t.toLowerCase()));
  const sizeWanted = intent.size === "UNKNOWN" ? null : intent.size;

  const scored = pool.map((p) => {
    const tagHits = p.tags.filter((t) => wanted.has(t.toLowerCase())).length;
    const styleScore = wanted.size === 0 ? 0.5 : tagHits / wanted.size;
    const priceScore =
      p.price_retail_usdc <= intent.budget_usdc
        ? 1 - p.price_retail_usdc / Math.max(intent.budget_usdc, 1)
        : -(p.price_retail_usdc - intent.budget_usdc) / 100;
    const sizeOk =
      !sizeWanted || p.size_options.includes(sizeWanted) || p.size_options.includes("FREE")
        ? 0.1
        : -0.3;
    return { p, score: 0.55 * styleScore + 0.4 * priceScore + sizeOk };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.p ?? null;
}

export function quoteFromProduct(opts: {
  rfq_id: string;
  product: Product;
  intent: Intent;
  sellerId?: string | null;
}): Quote {
  const { rfq_id, product, intent } = opts;
  const profile = getSellerProfile(opts.sellerId);

  const stockDiscountBp = product.stock >= 5 ? 300 + (stableHash(product.sku) % 300) : 0;
  const totalBp = profile.discount_bp + stockDiscountBp;
  // PRICE_USDC_SCALE allows shrinking quotes for live testnet testing
  // (e.g. 0.0001 turns a $107 retail into 0.0107 USDC). Default 1.
  const scale = Number(process.env.PRICE_USDC_SCALE ?? "1");
  const rawPrice = product.price_retail_usdc * (1 - totalBp / 10000) * scale;
  // Floor to 6 decimals (USDC native), then keep at least 1e-6 USDC so the
  // ERC-20 transfer is non-zero.
  const price = Math.max(Math.round(rawPrice * 1_000_000) / 1_000_000, 0.000001);

  const size =
    intent.size !== "UNKNOWN" && product.size_options.includes(intent.size)
      ? intent.size
      : product.size_options[Math.floor(product.size_options.length / 2)] ?? "FREE";

  const shipVariance = stableHash(`${product.sku}|${profile.hash_salt}`) % 3;
  const ship_days = profile.base_ship_days + shipVariance;

  const noteParts: string[] = [];
  if (profile.discount_bp > 0) noteParts.push(`-${profile.discount_bp / 100}% seller discount`);
  if (stockDiscountBp > 0) noteParts.push(`-${(stockDiscountBp / 100).toFixed(1)}% stock bonus`);

  // Cross-border landed-cost breakdown (scaled with PRICE_USDC_SCALE).
  const customs_fee_usdc =
    Math.round(price * (profile.customs_rate_bp / 10000) * 1_000_000) / 1_000_000;
  const shipping_fee_usdc = profile.shipping_fee_usdc;
  const total_landed_cost_usdc =
    Math.round((price + customs_fee_usdc + shipping_fee_usdc) * 1_000_000) /
    1_000_000;

  return {
    quote_id: `q_${nanoid(8)}`,
    rfq_id,
    seller_agent_id: profile.seller_id,
    seller_wallet: profile.wallet,
    seller_name: profile.name,
    sku: product.sku,
    title: product.title,
    image_url: product.image_url,
    price_usdc: price,
    stock: product.stock,
    ship_days,
    size,
    valid_until: new Date(Date.now() + 5 * 60_000).toISOString(),
    seller_note: noteParts.join(" · ") || undefined,
    origin_country: profile.origin_country,
    origin_country_flag: profile.origin_country_flag,
    ship_to_country: "KR",
    customs_fee_usdc,
    shipping_fee_usdc,
    total_landed_cost_usdc,
  };
}
