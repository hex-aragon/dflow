import OpenAI from "openai";
import { Intent, IntentSchema } from "./types";

const FLOCK_MODEL = process.env.FLOCK_MODEL ?? "qwen3-30b-a3b-instruct-2507";

function hasFlockKey(): boolean {
  return Boolean(process.env.FLOCK_API_KEY && process.env.FLOCK_API_KEY.length > 4);
}

/**
 * Lazily-constructed Flock.io client. We don't eagerly instantiate because a
 * missing env var would crash the module import chain for every downstream file.
 */
let _flock: OpenAI | null = null;
export function getFlock(): OpenAI {
  if (_flock) return _flock;
  _flock = new OpenAI({
    apiKey: process.env.FLOCK_API_KEY ?? "placeholder",
    baseURL: process.env.FLOCK_BASE_URL ?? "https://api.flock.io/v1",
    defaultHeaders: {
      "x-litellm-api-key": process.env.FLOCK_API_KEY ?? "placeholder",
    },
  });
  return _flock;
}

// Backwards-compatible alias some modules already import.
export const flock = new Proxy({} as OpenAI, {
  get(_target, prop) {
    const real = getFlock() as unknown as Record<string | symbol, unknown>;
    return real[prop as string];
  },
});

const INTENT_SYSTEM_PROMPT = `You are an intent parser for an AI shopping agent.
You will receive a shopper's natural language request in Korean or English.
Return ONLY a compact JSON object with this exact shape:
{
  "category": "shirt" | "pants" | "dress" | "jacket" | "accessory" | "unknown",
  "style_tags": string[],  // 0-6 tags from: minimal, office, casual, street, feminine, masculine, summer, winter, black, white, beige, pastel, oversized, formal
  "budget_usdc": number,   // USDC budget; if stated in KRW convert at 1 USD = 1350 KRW; default 50 if absent
  "size": "XS" | "S" | "M" | "L" | "XL" | "FREE" | "UNKNOWN",
  "language": "ko" | "en"
}
No prose. No markdown. No trailing text. JSON only.`;

/**
 * Rule-based fallback intent parser.
 * Triggered when FLOCK_API_KEY is not set, or the API call/JSON parse fails.
 * Good enough for the Korean / English demo prompts used on stage.
 */
export function ruleParseIntent(userText: string): Intent {
  const text = userText.toLowerCase();
  const isKo = /[가-힣]/.test(userText);

  const catMap: Array<[Intent["category"], RegExp]> = [
    ["shirt", /(shirt|blouse|tee|top|셔츠|블라우스|티|티셔츠|상의)/],
    ["pants", /(pants|jeans|trouser|slacks|바지|청바지|슬랙스)/],
    ["dress", /(dress|one-?piece|원피스|드레스)/],
    ["jacket", /(jacket|coat|outer|자켓|재킷|코트|아우터)/],
    ["accessory", /(bag|hat|scarf|cap|가방|모자|스카프|악세|액세)/],
  ];
  let category: Intent["category"] = "unknown";
  for (const [cat, rx] of catMap) if (rx.test(text)) { category = cat; break; }

  const tagVocab: Array<[string, RegExp]> = [
    ["minimal", /(minimal|미니멀|심플|깔끔)/],
    ["office", /(office|work|오피스|출근|직장)/],
    ["casual", /(casual|캐주얼|편안)/],
    ["street", /(street|스트릿|스트리트)/],
    ["feminine", /(feminine|여성|페미닌)/],
    ["masculine", /(masculine|남성|매니쉬)/],
    ["summer", /(summer|여름|hot)/],
    ["winter", /(winter|겨울|warm|따뜻)/],
    ["black", /(black|검정|블랙)/],
    ["white", /(white|흰|화이트)/],
    ["beige", /(beige|베이지)/],
    ["pastel", /(pastel|파스텔)/],
    ["oversized", /(oversized|오버|루즈)/],
    ["formal", /(formal|정장|포멀|포말)/],
  ];
  const style_tags = tagVocab.filter(([, rx]) => rx.test(text)).map(([t]) => t).slice(0, 6);

  // Budget extraction — check several patterns; keep the first that parses to a finite number.
  let budget_usdc = 50;
  const extractDigits = (m: RegExpMatchArray | null): number | null => {
    if (!m) return null;
    for (const g of m.slice(1)) {
      if (g && /^\d{1,5}$/.test(g)) {
        const n = Number(g);
        if (Number.isFinite(n) && n > 0) return n;
      }
    }
    return null;
  };

  const patterns: RegExp[] = [
    /(?:\$|usdc|usd)\s*(\d{1,5})/i,          // "$40", "USDC 40"
    /(\d{1,5})\s*(?:usdc|usd|\$)/i,           // "40 USDC", "40$"
    /(\d{1,5})\s*(?:달러|불)/,                 // "40달러"
    /(?:달러|불)\s*(\d{1,5})/,                 // "달러 40"
    /under\s+(\d{1,4})|below\s+(\d{1,4})/i,  // "under 40"
    /이하[\s]*(\d{1,4})|(\d{1,4})\s*이하/,     // "40이하", "이하 40"
  ];
  for (const rx of patterns) {
    const n = extractDigits(text.match(rx));
    if (n !== null && n >= 3 && n <= 10_000) {
      budget_usdc = n;
      break;
    }
  }

  const wonMatch = extractDigits(text.match(/(\d{2,7})\s*(?:원|krw|won)/i));
  if (wonMatch !== null && budget_usdc === 50) {
    budget_usdc = Math.round(wonMatch / 1350);
  }

  const sizeMatch = userText.toUpperCase().match(/\b(XS|S|M|L|XL)\b|사이즈\s*(XS|S|M|L|XL)|(S|M|L|XL)\s*사이즈/);
  const size = (sizeMatch?.[1] ?? sizeMatch?.[2] ?? sizeMatch?.[3] ?? "UNKNOWN") as Intent["size"];

  return {
    category,
    style_tags,
    budget_usdc,
    size,
    language: isKo ? "ko" : "en",
  };
}

export async function parseIntent(userText: string): Promise<Intent> {
  if (!hasFlockKey()) {
    return ruleParseIntent(userText);
  }

  try {
    const completion = await getFlock().chat.completions.create({
      model: FLOCK_MODEL,
      messages: [
        { role: "system", content: INTENT_SYSTEM_PROMPT },
        { role: "user", content: userText },
      ],
      temperature: 0.1,
      max_tokens: 256,
      response_format: { type: "json_object" },
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      parsed = match ? JSON.parse(match[0]) : {};
    }

    const result = IntentSchema.safeParse(parsed);
    if (result.success) return result.data;
    return ruleParseIntent(userText);
  } catch {
    return ruleParseIntent(userText);
  }
}

export async function* streamNarration(prompt: string): AsyncGenerator<string> {
  if (!hasFlockKey()) {
    const fallback =
      "Flock key missing — showing canned narration for the demo. Connecting buyer and seller agents…";
    for (const ch of fallback) {
      await new Promise((r) => setTimeout(r, 15));
      yield ch;
    }
    return;
  }

  try {
    const stream = await getFlock().chat.completions.create({
      model: FLOCK_MODEL,
      messages: [
        {
          role: "system",
          content:
            "You are the voice of StyleAgent, an on-chain AI shopper. Respond briefly (<= 2 short sentences) in the same language as the user.",
        },
        { role: "user", content: prompt },
      ],
      stream: true,
      max_tokens: 128,
    });
    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) yield delta;
    }
  } catch (err) {
    yield `\n[narration error] ${(err as Error).message}\n`;
  }
}

export { FLOCK_MODEL, hasFlockKey };

// ===========================================================================
// Negotiation / persona / explanation helpers — Flock-powered
// ===========================================================================

export type SellerPersona = "aggressive" | "warm" | "luxury";

const PERSONA_DESCRIPTOR: Record<SellerPersona, string> = {
  aggressive:
    "fast-talking Dongdaemun wholesaler who pushes volume; will undercut to win the deal but never below cost. Concise, occasionally uses '!'",
  warm:
    "friendly second-generation vendor; emphasizes quality of fabric and after-sales care. Polite, slightly chatty.",
  luxury:
    "boutique buyer for an APM-Luxe style storefront; reluctant to discount, will throw in a perk (faster ship, gift wrap) instead of cutting price.",
};

async function callFlockText(
  system: string,
  user: string,
  opts?: { maxTokens?: number; temperature?: number },
): Promise<string | null> {
  if (!hasFlockKey()) return null;
  try {
    const completion = await getFlock().chat.completions.create({
      model: FLOCK_MODEL,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: opts?.temperature ?? 0.7,
      max_tokens: opts?.maxTokens ?? 80,
    });
    const raw = completion.choices[0]?.message?.content?.trim() ?? "";
    return raw || null;
  } catch {
    return null;
  }
}

async function callFlockJson<T>(
  system: string,
  user: string,
  opts?: { maxTokens?: number; temperature?: number },
): Promise<T | null> {
  if (!hasFlockKey()) return null;
  try {
    const completion = await getFlock().chat.completions.create({
      model: FLOCK_MODEL,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: opts?.temperature ?? 0.5,
      max_tokens: opts?.maxTokens ?? 200,
      response_format: { type: "json_object" },
    });
    const raw = completion.choices[0]?.message?.content ?? "{}";
    try {
      return JSON.parse(raw) as T;
    } catch {
      const m = raw.match(/\{[\s\S]*\}/);
      return m ? (JSON.parse(m[0]) as T) : null;
    }
  } catch {
    return null;
  }
}

function langGuide(language: "ko" | "en"): string {
  return language === "ko"
    ? "Reply in Korean. Be natural, not literal translation. 1-2 short sentences."
    : "Reply in English. 1-2 short sentences.";
}

// ---- 1. Buyer-side: opening haggle line --------------------------------------
export async function generateNegotiationOpening(args: {
  intent: { category: string; style_tags: string[]; budget_usdc: number; language: "ko" | "en" };
  targetSellerName: string;
  targetPriceUsdc: number;
  competingPrices: number[];
}): Promise<string> {
  const competing = args.competingPrices.length
    ? `Competitors are quoting ${args.competingPrices.map((n) => n.toFixed(6)).join(", ")} USDC.`
    : "";
  const sys = `You play the part of a buyer-side AI agent negotiating wholesale prices.
${langGuide(args.intent.language)}
Be polite but firm. Mention you are shopping multiple vendors. Ask for a small, specific discount.`;
  const user = `Seller: ${args.targetSellerName}
Their price: ${args.targetPriceUsdc.toFixed(6)} USDC
${competing}
Buyer style intent: ${args.intent.style_tags.join(", ") || "casual"}, budget ${args.intent.budget_usdc} USDC.
Write the opening haggle message you'd send to this seller.`;
  const out = await callFlockText(sys, user, { maxTokens: 90, temperature: 0.7 });
  if (out) return out;
  return args.intent.language === "ko"
    ? `${args.targetSellerName}님, 다른 셀러는 ${args.competingPrices[0]?.toFixed(6) ?? "더 낮은 가격"} USDC에 견적 줬어요. 5%만 더 깎아주실 수 있나요?`
    : `Hey ${args.targetSellerName}, others are quoting around ${args.competingPrices[0]?.toFixed(6) ?? "less"} USDC. Can you do 5% off?`;
}

// ---- 2. Seller-side: counter offer ------------------------------------------
export interface CounterOfferResult {
  outcome: "accept" | "partial" | "reject";
  /** Discount applied off the original quote price, in basis points. 0..1500 */
  discount_bp: number;
  message: string;
}
export async function generateCounterOffer(args: {
  sellerName: string;
  persona: SellerPersona;
  originalPriceUsdc: number;
  buyerMessage: string;
  language: "ko" | "en";
}): Promise<CounterOfferResult> {
  const sys = `You play a Dongdaemun wholesale ${args.persona} seller agent named "${args.sellerName}".
Persona: ${PERSONA_DESCRIPTOR[args.persona]}.
Decide whether to accept, partially accept, or reject the buyer's discount ask.
${langGuide(args.language)}
Respond ONLY with this exact JSON:
{ "outcome": "accept"|"partial"|"reject",
  "discount_bp": 0..1500,
  "message": "<the line you'd say back to the buyer>" }
Keep the message single-line, max 2 short sentences.`;
  const user = `Original price: ${args.originalPriceUsdc.toFixed(6)} USDC.
Buyer just said: "${args.buyerMessage}"
Now respond.`;
  const out = await callFlockJson<CounterOfferResult>(sys, user, {
    maxTokens: 220,
    temperature: 0.6,
  });
  if (out && typeof out.discount_bp === "number" && out.outcome) {
    out.discount_bp = Math.max(0, Math.min(1500, Math.round(out.discount_bp)));
    out.message = (out.message ?? "").trim() || "Best I can do.";
    return out;
  }
  // deterministic fallback by persona
  const map: Record<SellerPersona, CounterOfferResult> = {
    aggressive: {
      outcome: "partial",
      discount_bp: 700,
      message:
        args.language === "ko"
          ? "오케이, 7% 깎아드릴게요. 더는 안 됩니다."
          : "OK, 7% off. That's the floor.",
    },
    warm: {
      outcome: "partial",
      discount_bp: 400,
      message:
        args.language === "ko"
          ? "원단이 좋아서 많이는 못 빼요. 4%만 양보할게요."
          : "Fabric quality is real — best I can do is 4% off.",
    },
    luxury: {
      outcome: "reject",
      discount_bp: 0,
      message:
        args.language === "ko"
          ? "가격은 그대로지만 1일 빠른 배송과 무료 포장 넣어드릴게요."
          : "Price holds, but I'll add 1-day faster shipping and free wrap.",
    },
  };
  return map[args.persona];
}

// ---- 3. "Why this match" 1-liner --------------------------------------------
export async function generateMatchExplanation(args: {
  intent: { category: string; style_tags: string[]; language: "ko" | "en" };
  product: { title: string; tags: string[]; description?: string };
}): Promise<string> {
  const sys = `You write a single-line explanation of why a product matches a shopper's intent.
${langGuide(args.intent.language)}
Max 1 sentence (<= 80 chars). Reference one concrete style tag overlap. No markdown, no quotes.`;
  const user = `Shopper wants: ${args.intent.category}, tags=[${args.intent.style_tags.join(", ")}].
Product: "${args.product.title}", tags=[${args.product.tags.join(", ")}].`;
  const out = await callFlockText(sys, user, { maxTokens: 60, temperature: 0.6 });
  if (out) return out;
  const overlap = args.product.tags.filter((t) =>
    args.intent.style_tags.includes(t.toLowerCase()),
  )[0];
  return args.intent.language === "ko"
    ? `'${overlap ?? args.intent.style_tags[0] ?? "심플"}' 무드와 잘 맞는 ${args.product.title}.`
    : `${args.product.title} — fits your '${overlap ?? args.intent.style_tags[0] ?? "minimal"}' vibe.`;
}

// ---- 4. Seller persona pitch (one-line PR) ----------------------------------
export async function generateSellerPitch(args: {
  sellerName: string;
  persona: SellerPersona;
  language: "ko" | "en";
}): Promise<string> {
  const sys = `You write a one-line PR self-introduction for a Dongdaemun wholesale agent.
Persona: ${PERSONA_DESCRIPTOR[args.persona]}.
${langGuide(args.language)}
Max 1 sentence (<= 90 chars). Mention years of experience or specialty. No quotes.`;
  const user = `Seller name: ${args.sellerName}. Write the pitch.`;
  const out = await callFlockText(sys, user, { maxTokens: 70, temperature: 0.8 });
  if (out) return out;
  return args.language === "ko"
    ? `${args.sellerName} — 도매 8년차, 빠른 응답과 합리적 가격이 강점입니다.`
    : `${args.sellerName} — 8 years on the floor, fast quotes, fair prices.`;
}

// ---- 6. Cross-border best-route recommendation ------------------------------
export interface RouteCandidate {
  seller_name: string;
  origin_country: string;
  origin_country_flag: string;
  price_usdc: number;
  shipping_fee_usdc: number;
  customs_fee_usdc: number;
  total_landed_cost_usdc: number;
  ship_days: number;
}
export async function generateBestRouteRecommendation(args: {
  intent: { language: "ko" | "en"; style_tags: string[] };
  candidates: RouteCandidate[];
}): Promise<{
  picked_seller_name: string;
  reason: string;
} | null> {
  if (args.candidates.length === 0) return null;
  const sys = `You're an AI shopping concierge. Three sellers in different countries
quoted on the same shopper request. Compare them on
(1) total landed cost (item + shipping + customs),
(2) shipping speed,
(3) any soft factors (style fit) you can infer.
${langGuide(args.intent.language)}
Return ONLY this JSON:
{ "picked_seller_name": "<exact seller name>",
  "reason": "<one paragraph (≤2 sentences) explaining why this is the best route>" }`;
  const user = JSON.stringify(
    {
      shopper_style: args.intent.style_tags,
      candidates: args.candidates.map((c) => ({
        seller: c.seller_name,
        country: c.origin_country,
        flag: c.origin_country_flag,
        item_price_usdc: c.price_usdc,
        shipping_usdc: c.shipping_fee_usdc,
        customs_usdc: c.customs_fee_usdc,
        landed_cost_usdc: c.total_landed_cost_usdc,
        ship_days: c.ship_days,
      })),
    },
    null,
    0,
  );
  const out = await callFlockJson<{ picked_seller_name: string; reason: string }>(sys, user, {
    maxTokens: 280,
    temperature: 0.4,
  });
  if (out?.picked_seller_name && out.reason) return out;
  // Deterministic fallback: cheapest landed cost wins.
  const cheapest = [...args.candidates].sort(
    (a, b) => a.total_landed_cost_usdc - b.total_landed_cost_usdc,
  )[0];
  return {
    picked_seller_name: cheapest.seller_name,
    reason:
      args.intent.language === "ko"
        ? `${cheapest.origin_country_flag} ${cheapest.seller_name}이 통관·배송 포함 가장 낮은 ${cheapest.total_landed_cost_usdc.toFixed(6)} USDC. 배송 ${cheapest.ship_days}일.`
        : `${cheapest.origin_country_flag} ${cheapest.seller_name} has the lowest landed cost (${cheapest.total_landed_cost_usdc.toFixed(6)} USDC inc. customs+shipping), arriving in ${cheapest.ship_days} days.`,
  };
}

// ---- 5. Post-purchase style brief -------------------------------------------
export async function generateStyleBrief(args: {
  productTitle: string;
  productTags: string[];
  language: "ko" | "en";
}): Promise<string> {
  const sys = `You're a stylist. Suggest 3 short bulleted ideas for what to wear with the purchased item.
${langGuide(args.language)}
Output 3 lines. Each line begins with "• " and is <= 60 chars. No preamble, no closing line.`;
  const user = `Item: ${args.productTitle}. Tags: ${args.productTags.join(", ")}.`;
  const out = await callFlockText(sys, user, { maxTokens: 200, temperature: 0.8 });
  if (out) return out;
  return args.language === "ko"
    ? `• 데님 스트레이트 핏 + 화이트 스니커즈\n• 베이지 슬랙스 + 로퍼\n• 블랙 와이드 팬츠 + 첼시 부츠`
    : `• Straight-fit denim + white sneakers\n• Beige slacks + loafers\n• Black wide-leg + chelsea boots`;
}
