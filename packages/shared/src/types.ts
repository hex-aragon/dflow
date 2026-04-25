import { z } from "zod";

export const IntentSchema = z.object({
  category: z.enum(["shirt", "pants", "dress", "jacket", "accessory", "unknown"]),
  style_tags: z.array(z.string()).max(8),
  budget_usdc: z.number().min(0).max(10_000),
  size: z.enum(["XS", "S", "M", "L", "XL", "FREE", "UNKNOWN"]),
  language: z.enum(["ko", "en"]).default("ko"),
});
export type Intent = z.infer<typeof IntentSchema>;

export const ProductSchema = z.object({
  sku: z.string(),
  title: z.string(),
  image_url: z.string().url(),
  price_wholesale_krw: z.number().int().nonnegative(),
  price_retail_usdc: z.number().nonnegative(),
  stock: z.number().int().nonnegative(),
  category: z.string(),
  tags: z.array(z.string()),
  size_options: z.array(z.string()),
  vendor: z.string(),
  description_snippet: z.string().default(""),
});
export type Product = z.infer<typeof ProductSchema>;

export const RFQSchema = z.object({
  rfq_id: z.string(),
  buyer_agent_id: z.string(),
  buyer_wallet: z.string(),
  intent: IntentSchema,
  created_at: z.string(),
});
export type RFQ = z.infer<typeof RFQSchema>;

export const QuoteSchema = z.object({
  quote_id: z.string(),
  rfq_id: z.string(),
  seller_agent_id: z.string(),
  seller_wallet: z.string(),
  seller_name: z.string(),
  sku: z.string(),
  title: z.string(),
  image_url: z.string().url(),
  price_usdc: z.number().nonnegative(),
  stock: z.number().int().nonnegative(),
  ship_days: z.number().int().nonnegative(),
  size: z.string(),
  valid_until: z.string(),
  seller_note: z.string().optional(),
  // Cross-border landed-cost fields (added for global route comparison)
  origin_country: z.string().optional(),     // ISO-3166-1 alpha-2 (US, JP, FR, KR…)
  origin_country_flag: z.string().optional(),// 🇺🇸 🇯🇵 🇫🇷 🇰🇷 …
  ship_to_country: z.string().optional(),    // default "KR"
  customs_fee_usdc: z.number().nonnegative().optional(),
  shipping_fee_usdc: z.number().nonnegative().optional(),
  total_landed_cost_usdc: z.number().nonnegative().optional(),
});
export type Quote = z.infer<typeof QuoteSchema>;

export const NoMatchSchema = z.object({
  rfq_id: z.string(),
  seller_agent_id: z.string(),
  reason: z.string(),
});
export type NoMatch = z.infer<typeof NoMatchSchema>;

export const QuoteResponseSchema = z.union([
  z.object({ type: z.literal("QUOTE"), quote: QuoteSchema }),
  z.object({ type: z.literal("NO_MATCH"), no_match: NoMatchSchema }),
]);
export type QuoteResponse = z.infer<typeof QuoteResponseSchema>;

/**
 * Order request carries enough info for the seller to build the Shopify order
 * without any cross-request state. `tx_hash` is set after the x402 payment.
 */
export const OrderRequestSchema = z.object({
  quote_id: z.string(),
  sku: z.string(),
  title: z.string(),
  image_url: z.string().url(),
  size: z.string(),
  buyer_wallet: z.string(),
  amount_usdc: z.number().nonnegative(),
  tx_hash: z.string().optional(),
  explorer_url: z.string().url().optional(),
});
export type OrderRequest = z.infer<typeof OrderRequestSchema>;

export const OrderReceiptSchema = z.object({
  order_id: z.string(),
  order_number: z.number().int(),
  status: z.enum(["accepted", "preparing", "shipped"]),
  ems_tracking: z.string(),
  estimated_delivery_days: z.number().int().nonnegative(),
  confirmation_email_preview_url: z.string().optional(),
  // Set when the order was actually written to a real Shopify store via the
  // Admin API; `source` lets the UI label the badge ("Shopify" vs "Mock").
  order_admin_url: z.string().url().optional(),
  source: z.enum(["shopify", "mock"]).optional(),
});
export type OrderReceipt = z.infer<typeof OrderReceiptSchema>;

export const SSE_EVENTS = [
  "user_message",
  "intent_parsed",
  "sellers_found",
  "job_initiated",
  "quote_received",
  "no_match_received",
  "scoring_done",
  "payment_initiated",
  "x402_challenge",
  "payment_confirmed",
  "order_sent",
  "order_created",
  "shopify_event",
  "final",
  "error",
] as const;
export type SSEEventType = (typeof SSE_EVENTS)[number];
