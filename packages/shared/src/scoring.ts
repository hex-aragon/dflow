import type { Intent, Quote } from "./types";

export interface ScoredQuote {
  quote: Quote;
  score: number;
  breakdown: {
    price_score: number;
    style_match: number;
    stock_bonus: number;
    ship_penalty: number;
    budget_penalty: number;
  };
}

/**
 * Rank a set of quotes for a given intent.
 *
 * Scoring (0.0 — 1.0ish):
 *   0.45 × price_score × budget_penalty
 * + 0.40 × style_match
 * + 0.10 × stock_bonus
 * + ship_penalty (small negative if slow shipping)
 */
export function rankQuotes(quotes: Quote[], intent: Intent): ScoredQuote[] {
  if (quotes.length === 0) return [];

  const prices = quotes.map((q) => q.price_usdc);
  const priceMin = Math.min(...prices);
  const priceMax = Math.max(...prices);
  const priceSpread = Math.max(priceMax - priceMin, 1);

  const wantedTags = new Set(intent.style_tags.map((t) => t.toLowerCase()));

  const scored: ScoredQuote[] = quotes.map((quote) => {
    const price_score = 1 - (quote.price_usdc - priceMin) / priceSpread;
    const budget_penalty = quote.price_usdc > intent.budget_usdc ? 0.5 : 1;

    const stock_bonus = quote.stock >= 3 ? 0.1 : 0;
    const ship_penalty = quote.ship_days <= 3 ? 0 : -0.05 * (quote.ship_days - 3);

    const titleLower = quote.title.toLowerCase();
    let matchHits = 0;
    for (const t of wantedTags) if (titleLower.includes(t)) matchHits += 1;
    const style_match =
      wantedTags.size === 0 ? 0.5 : Math.min(1, matchHits / wantedTags.size);

    const score =
      0.45 * price_score * budget_penalty +
      0.4 * style_match +
      stock_bonus +
      ship_penalty;

    return {
      quote,
      score: Number(score.toFixed(4)),
      breakdown: {
        price_score: Number(price_score.toFixed(3)),
        style_match: Number(style_match.toFixed(3)),
        stock_bonus,
        ship_penalty,
        budget_penalty,
      },
    };
  });

  return scored.sort((a, b) => b.score - a.score);
}
