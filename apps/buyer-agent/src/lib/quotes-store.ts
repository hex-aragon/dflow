/**
 * In-memory map of quote_id -> full quote + seller endpoint.
 * Populated when /api/chat receives a QUOTE, read by /api/accept when
 * the user clicks "buy". Survives HMR via globalThis.
 */

import type { Quote } from "@styleagent/shared";

interface StoredQuote {
  quote: Quote;
  seller_endpoint: string;
  seller_wallet: string;
  stored_at: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __quotes_store__: Map<string, StoredQuote> | undefined;
}

const store: Map<string, StoredQuote> =
  globalThis.__quotes_store__ ?? (globalThis.__quotes_store__ = new Map());

const TTL_MS = 10 * 60_000;

export function saveQuote(quote: Quote, sellerEndpoint: string, sellerWallet: string): void {
  store.set(quote.quote_id, {
    quote,
    seller_endpoint: sellerEndpoint,
    seller_wallet: sellerWallet,
    stored_at: Date.now(),
  });
}

export function getQuote(quoteId: string): StoredQuote | null {
  const hit = store.get(quoteId);
  if (!hit) return null;
  if (Date.now() - hit.stored_at > TTL_MS) {
    store.delete(quoteId);
    return null;
  }
  return hit;
}
