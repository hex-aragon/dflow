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
