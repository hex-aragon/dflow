// Deterministic product generator → packages/shared/data/products.json
// Run with: node scripts/gen_products.mjs

import { writeFileSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../packages/shared/data/products.json");

const CATEGORIES = [
  {
    code: "SHI",
    cat: "shirt",
    titles: [
      "Oxford", "Linen Shirt", "Silky Blouse", "Crisp White Button-Up",
      "Striped Office Shirt", "Black Mock-Neck", "Pin-Tuck Blouse",
      "Western Denim Shirt", "Boxy Tee", "Ribbed Polo",
      "Pastel Camp Collar", "Pleated Front Blouse", "Bow-Tie Blouse",
      "Cropped Tee", "Henley Long Sleeve", "Sheer Layer Top",
      "Mandarin Collar Shirt", "Open-Knit Polo", "Tailored Office Shirt",
      "Pocket Tee 2-Pack",
      // +10 NEW
      "Slub Cotton Tee", "Cuban Collar Shirt", "Dolman Sleeve Top",
      "Wrap-Front Blouse", "Striped Sailor Tee", "Boxy Linen Shirt",
      "Pleated Bib Shirt", "Soft Modal Tee", "Tencel Office Shirt",
      "Oversized Striped Shirt",
    ],
    tagsPool: ["minimal", "office", "white", "black", "casual", "summer", "formal", "pastel"],
    krwRange: [25000, 90000],
  },
  {
    code: "PNT",
    cat: "pants",
    titles: [
      "Wide-Leg Trousers", "Slim Slacks", "Straight Denim", "Cropped Chino",
      "Pleated Pants", "Tailored Cigarette", "Cargo Pants", "Jogger Pants",
      "Belted Linen Pants", "Stretch Slacks", "Mom Jeans", "Boyfriend Denim",
      "Tapered Trousers", "Tencel Wide Pants", "Dressy Bermuda",
      "Pin-Tuck Slacks", "Office Wide Slacks", "Two-Tuck Trousers",
      "Distressed Denim", "Knit Lounge Pants",
      // +10 NEW
      "Faux-Leather Pants", "Linen Drawstring Pants", "Pleated Wool Slacks",
      "Cropped Flare Jeans", "Skirt-Front Wide Pants", "Pull-On Trousers",
      "Cuffed Chino Shorts", "Jersey Track Pants", "Denim Carpenter Pants",
      "High-Rise Tailored Slacks",
    ],
    tagsPool: ["minimal", "office", "casual", "street", "oversized", "black", "beige", "formal"],
    krwRange: [38000, 110000],
  },
  {
    code: "DRS",
    cat: "dress",
    titles: [
      "Slip Dress", "Knit Mini Dress", "Wrap Dress", "Linen Maxi",
      "Pleated Midi", "Halter Dress", "A-Line Office Dress",
      "Pinafore Dress", "Smock Dress", "Sleeveless Shirt Dress",
      "Tiered Maxi", "Cami Dress", "Belted Trench Dress",
      "Square-Neck Dress", "Ribbed Knit Dress", "Mock-Neck Mini",
      "Floral Midi", "Cut-Out Mini", "Long Sleeve Maxi",
      "Cocktail Dress",
      // +10 NEW
      "Off-Shoulder Mini", "Bandeau Maxi", "Polka Dot Midi",
      "Strapless Slip Dress", "Wool Pinafore", "Silk Cami Slip",
      "Pleated Halter Maxi", "Knit Bodycon Mini", "Lace Trim Mini",
      "Linen Wrap Maxi",
    ],
    tagsPool: ["feminine", "summer", "pastel", "minimal", "office", "winter", "black", "white"],
    krwRange: [42000, 130000],
  },
  {
    code: "JKT",
    cat: "jacket",
    titles: [
      "Single Trench", "Cropped Blazer", "Oversized Blazer", "Quilted Liner",
      "Wool Pea Coat", "Hooded Windbreaker", "Faux Leather Biker",
      "Bomber Jacket", "Suede Trucker", "Denim Trucker",
      "Lightweight Anorak", "Long Wool Coat", "Tweed Jacket",
      "Cardigan Jacket", "Field Jacket", "Quilted Bomber",
      "Sherpa Pullover", "Down Puffer", "Workwear Chore Coat",
      "Belted Wool Coat",
      // +10 NEW
      "Reversible Shearling", "Padded Vest", "Cropped Trench",
      "Boxy Wool Blazer", "Cape Coat", "Houndstooth Blazer",
      "Mac Coat", "Quilted Field Jacket", "Tailored Tuxedo Blazer",
      "Knit Cardigan Coat",
    ],
    tagsPool: ["winter", "office", "minimal", "street", "black", "beige", "oversized", "formal"],
    krwRange: [70000, 220000],
  },
  {
    code: "HOD",
    cat: "shirt", // hoodie/knit treated as upper for matching
    titles: [
      "Boxy Hoodie", "Heavy Knit Pullover", "Cable Knit Sweater",
      "Half-Zip Pullover", "Cropped Hoodie", "Mock-Neck Knit",
      "Oversized Cardigan", "Color Block Hoodie", "Logo Hoodie",
      "Fine Gauge Sweater", "Striped Knit Top", "Wool Turtleneck",
      "Boucle Cardigan", "Quarter-Zip Sweat", "Track Hoodie",
      "Sherpa Hoodie", "Mohair Sweater", "V-Neck Knit",
      "Big Pocket Hoodie", "Cropped Knit",
      // +10 NEW
      "Vintage Wash Hoodie", "Cropped Cardigan", "Aran Cable Sweater",
      "Patch Pocket Hoodie", "Side-Slit Knit", "Two-Tone Crewneck",
      "Distressed Knit", "Reverse Weave Hoodie", "Wrap-Knit Top",
      "Striped Boxy Sweater",
    ],
    tagsPool: ["casual", "street", "oversized", "winter", "minimal", "black", "white", "pastel"],
    krwRange: [38000, 95000],
  },
  {
    code: "ACC",
    cat: "accessory",
    titles: [
      "Tote Bag", "Mini Crossbody", "Bucket Hat", "Cashmere Scarf",
      "Wool Beanie", "Leather Belt", "Canvas Cap", "Pearl Necklace",
      "Hoop Earrings", "Silk Scarf", "Card Holder", "Sunglasses",
      "Hair Clip Set", "Watch Strap", "Tassel Loafer", "Beaded Bracelet",
      "Knit Gloves", "Crochet Bag", "Bandana", "Ear Cuff",
      // +10 NEW
      "Mini Backpack", "Felt Fedora", "Long Wallet", "Fur Pompom Keychain",
      "Quilted Shoulder Bag", "Nylon Belt Bag", "Square Pendant Necklace",
      "Embroidered Patch Cap", "Suede Cardholder", "Floral Hair Pin Set",
    ],
    tagsPool: ["minimal", "street", "feminine", "summer", "winter", "black", "beige", "pastel"],
    krwRange: [12000, 70000],
  },
];

const SIZE_BY_CAT = {
  shirt: ["S", "M", "L"],
  pants: ["S", "M", "L", "XL"],
  dress: ["S", "M", "L"],
  jacket: ["M", "L", "XL"],
  accessory: ["FREE"],
};

const VENDORS = ["Vendor A (Migliore)", "Vendor B (APM Luxe)", "Vendor C (Doota)", "Vendor D (Ddm Hub)", "Vendor E (Apm Luxe)"];

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const products = [];
let seedCounter = 1;

// Category → swatch palette (placehold.co bg/fg pairs).
// Keys are deterministic-ish "moods" so each category has visual variety
// without ever returning a wrong-domain image.
const CATEGORY_SWATCHES = {
  shirt: [
    ["F3F4F6", "1F2937"], // light gray
    ["E0E7FF", "1E3A8A"], // light indigo
    ["FFFBEB", "92400E"], // warm cream
  ],
  pants: [
    ["1F2937", "F9FAFB"], // dark slate
    ["3F3F46", "FAFAFA"], // graphite
    ["475569", "F8FAFC"], // navy slate
  ],
  dress: [
    ["FCE7F3", "9D174D"], // pink
    ["FCE7E7", "991B1B"], // rose
    ["F5D0FE", "701A75"], // lilac
  ],
  jacket: [
    ["292524", "F5F5F4"], // espresso
    ["365314", "ECFCCB"], // forest
    ["422006", "FEF3C7"], // walnut
  ],
  accessory: [
    ["FEF3C7", "78350F"], // mustard
    ["E0F2FE", "075985"], // sky
    ["DCFCE7", "14532D"], // mint
  ],
};

// ===========================================================================
// Curated Pexels stock photos per category. Pulled from public search pages
// and verified 200 OK. These are CC-licensed and served straight off the
// Pexels CDN (no API key required for the static photo URL).
// ===========================================================================
const PEXELS_PHOTO_IDS = {
  shirt: [
    11546650, 33888195, 15185872, 7682248, 18240957, 4456775, 37166937,
    5263290, 22441295, 9587148, 6746959, 7752618, 5772142, 28781651, 4456784,
  ],
  pants: [
    7202826, 31400265, 17135748, 17082930, 19995460, 7000908, 2897539,
    36452652, 29616932, 7861079, 4687038, 7621066,
  ],
  dress: [
    17471951, 17472389, 17471732, 17471619, 17471733, 17472034, 7249953,
    31909258, 8576047, 30863427, 36976748, 11701371,
  ],
  jacket: [
    12002802, 9968481, 20876216, 5263474, 9968422, 7653719, 9643961,
    5263498, 9968526, 4014487, 15293427, 31508483,
  ],
  accessory: [
    27849638, 23223842, 35666033, 26610519, 31929486, 36364967, 36365230,
    23223849, 36367484, 5706269, 7953286, 33138008,
  ],
};

function pexelsPhotoUrl(category, seedNum) {
  const pool = PEXELS_PHOTO_IDS[category] ?? PEXELS_PHOTO_IDS.shirt;
  const id = pool[seedNum % pool.length];
  // Canonical Pexels CDN URL — works without an API key.
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=400&h=600&fit=crop`;
}

// XML-safe characters for inline SVG.
function xmlEscape(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const CATEGORY_LABEL = {
  shirt: "Shirt",
  pants: "Pants",
  dress: "Dress",
  jacket: "Jacket",
  accessory: "Accessory",
};

// Detailed category illustrations (stroke + fill + accents). 400×600 canvas,
// designed to feel like a fashion lookbook line drawing rather than a flat icon.
function categoryArt(category, fg, accent) {
  switch (category) {
    case "shirt":
      return `
        <!-- shirt body -->
        <path d="M125 190 L165 160 Q200 150 235 160 L275 190 L305 215 L305 295 L268 275 L268 460 L132 460 L132 275 L95 295 L95 215 Z"
              fill="${fg}" opacity="0.92"/>
        <!-- collar opening -->
        <path d="M168 162 L200 200 L232 162 L228 158 L200 188 L172 158 Z" fill="${accent}" opacity="0.95"/>
        <!-- placket -->
        <line x1="200" y1="200" x2="200" y2="445" stroke="${accent}" stroke-width="3" opacity="0.85"/>
        <!-- buttons -->
        <circle cx="200" cy="240" r="3.5" fill="${accent}"/>
        <circle cx="200" cy="290" r="3.5" fill="${accent}"/>
        <circle cx="200" cy="340" r="3.5" fill="${accent}"/>
        <circle cx="200" cy="390" r="3.5" fill="${accent}"/>
        <!-- chest pocket -->
        <rect x="232" y="240" width="32" height="38" fill="none" stroke="${accent}" stroke-width="2" opacity="0.7"/>
        <!-- cuffs -->
        <line x1="100" y1="230" x2="132" y2="265" stroke="${accent}" stroke-width="2" opacity="0.6"/>
        <line x1="300" y1="230" x2="268" y2="265" stroke="${accent}" stroke-width="2" opacity="0.6"/>
      `;
    case "pants":
      return `
        <!-- waistband -->
        <rect x="148" y="170" width="104" height="28" rx="2" fill="${fg}"/>
        <!-- left leg -->
        <path d="M148 198 L196 198 L194 460 L156 460 Z" fill="${fg}" opacity="0.92"/>
        <!-- right leg -->
        <path d="M204 198 L252 198 L244 460 L206 460 Z" fill="${fg}" opacity="0.92"/>
        <!-- center seam -->
        <line x1="200" y1="198" x2="200" y2="455" stroke="${accent}" stroke-width="2" opacity="0.5"/>
        <!-- belt loops -->
        <rect x="158" y="170" width="4" height="14" fill="${accent}"/>
        <rect x="198" y="170" width="4" height="14" fill="${accent}"/>
        <rect x="238" y="170" width="4" height="14" fill="${accent}"/>
        <!-- button -->
        <circle cx="200" cy="183" r="3" fill="${accent}"/>
        <!-- pockets -->
        <path d="M155 200 L175 215 L155 215 Z" fill="${accent}" opacity="0.45"/>
        <path d="M245 200 L225 215 L245 215 Z" fill="${accent}" opacity="0.45"/>
      `;
    case "dress":
      return `
        <!-- bodice -->
        <path d="M170 165 L230 165 L240 200 L228 220 L172 220 L160 200 Z" fill="${fg}" opacity="0.93"/>
        <!-- waist -->
        <path d="M172 220 L228 220 L232 245 L168 245 Z" fill="${fg}"/>
        <!-- skirt (A-line maxi) -->
        <path d="M168 245 L232 245 L300 460 L100 460 Z" fill="${fg}" opacity="0.92"/>
        <!-- neckline accent -->
        <path d="M180 165 Q200 180 220 165" fill="none" stroke="${accent}" stroke-width="2.5"/>
        <!-- waist sash -->
        <rect x="168" y="232" width="64" height="6" fill="${accent}" opacity="0.85"/>
        <!-- hem stitching -->
        <path d="M104 455 Q200 470 296 455" fill="none" stroke="${accent}" stroke-width="2" opacity="0.6"/>
        <!-- pleats -->
        <line x1="170" y1="245" x2="135" y2="455" stroke="${accent}" stroke-width="1.2" opacity="0.4"/>
        <line x1="200" y1="245" x2="200" y2="460" stroke="${accent}" stroke-width="1.2" opacity="0.4"/>
        <line x1="230" y1="245" x2="265" y2="455" stroke="${accent}" stroke-width="1.2" opacity="0.4"/>
      `;
    case "jacket":
      return `
        <!-- jacket body -->
        <path d="M125 195 L165 165 L200 195 L235 165 L275 195 L305 220 L295 460 L240 460 L240 285 L160 285 L160 460 L105 460 L95 220 Z"
              fill="${fg}" opacity="0.93"/>
        <!-- left lapel -->
        <path d="M165 165 L200 195 L185 290 L155 220 Z" fill="${accent}" opacity="0.85"/>
        <!-- right lapel -->
        <path d="M235 165 L200 195 L215 290 L245 220 Z" fill="${accent}" opacity="0.85"/>
        <!-- center placket -->
        <line x1="200" y1="195" x2="200" y2="455" stroke="${accent}" stroke-width="2" opacity="0.7"/>
        <!-- buttons (double-breasted) -->
        <circle cx="185" cy="320" r="4" fill="${accent}"/>
        <circle cx="215" cy="320" r="4" fill="${accent}"/>
        <circle cx="185" cy="360" r="4" fill="${accent}"/>
        <circle cx="215" cy="360" r="4" fill="${accent}"/>
        <!-- pocket flaps -->
        <rect x="135" y="380" width="50" height="14" fill="none" stroke="${accent}" stroke-width="1.8" opacity="0.6"/>
        <rect x="215" y="380" width="50" height="14" fill="none" stroke="${accent}" stroke-width="1.8" opacity="0.6"/>
      `;
    case "accessory":
      return `
        <!-- bag body -->
        <rect x="115" y="240" width="170" height="200" rx="10" fill="${fg}" opacity="0.93"/>
        <!-- handles -->
        <path d="M150 240 Q150 175 200 175 Q250 175 250 240"
              fill="none" stroke="${fg}" stroke-width="10"/>
        <!-- front pocket -->
        <rect x="135" y="290" width="130" height="80" rx="6" fill="${accent}" opacity="0.4"/>
        <!-- buckle -->
        <rect x="190" y="240" width="20" height="14" rx="2" fill="${accent}"/>
        <!-- stitching -->
        <path d="M125 250 L275 250 M125 430 L275 430"
              stroke="${accent}" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.6"/>
      `;
    default:
      return "";
  }
}

function svgPlaceholderDataUri(category, title, seedNum) {
  const palette = CATEGORY_SWATCHES[category] ?? CATEGORY_SWATCHES.shirt;
  const [bg, fg] = palette[seedNum % palette.length];
  const label = CATEGORY_LABEL[category] ?? "Item";
  const safeTitle = xmlEscape((title ?? "").slice(0, 28));

  // Subtle vertical gradient + soft accent for clothing details.
  const gradId = `g${seedNum % 9999}`;
  const fgHex = `#${fg}`;
  const art = categoryArt(category, fgHex, fgHex);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600">
<defs>
<linearGradient id="${gradId}" x1="0%" y1="0%" x2="0%" y2="100%">
<stop offset="0%" stop-color="#${bg}"/>
<stop offset="100%" stop-color="#${bg}" stop-opacity="0.55"/>
</linearGradient>
</defs>
<rect width="400" height="600" fill="url(#${gradId})"/>
<rect x="0" y="0" width="400" height="600" fill="#${fg}" opacity="0.04"/>
${art}
<rect x="20" y="540" width="360" height="42" rx="6" fill="#${fg}" opacity="0.08"/>
<text x="200" y="560" text-anchor="middle" font-family="-apple-system,Segoe UI,Roboto,sans-serif" font-size="11" letter-spacing="3" font-weight="700" fill="#${fg}" opacity="0.7">${xmlEscape(label.toUpperCase())}</text>
<text x="200" y="578" text-anchor="middle" font-family="-apple-system,Segoe UI,Roboto,sans-serif" font-size="14" font-weight="600" fill="#${fg}">${safeTitle}</text>
</svg>`;
  // Strip newlines + comments to a single line, but keep one space between
  // every attribute so `Z" fill=...` doesn't collapse into `Z"fill=...`.
  const oneline = svg
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return "data:image/svg+xml;utf8," + encodeURIComponent(oneline);
}

for (const c of CATEGORIES) {
  for (let i = 0; i < c.titles.length; i++) {
    const r = mulberry32(seedCounter++ * 9301);
    const sku = `DDM-${c.code}-${String(i + 1).padStart(3, "0")}`;
    const title = c.titles[i];
    const krw = Math.round(c.krwRange[0] + r() * (c.krwRange[1] - c.krwRange[0]));
    const price_retail_usdc =
      Math.round((krw / 1350) * (1 + r() * 0.6) * 100) / 100; // mark-up 0..60%
    const stock = Math.floor(r() * 18) + 2;
    const numTags = 2 + Math.floor(r() * 3);
    const tags = [];
    const pool = [...c.tagsPool];
    while (tags.length < numTags && pool.length) {
      const idx = Math.floor(r() * pool.length);
      tags.push(pool.splice(idx, 1)[0]);
    }
    const size_options = SIZE_BY_CAT[c.cat] ?? ["FREE"];
    const vendor = VENDORS[Math.floor(r() * VENDORS.length)];
    // Real fashion photo from Pexels (CC-licensed, deterministic per SKU).
    // Falls back to inline SVG only if the category has no curated pool.
    const seedNum = Math.abs(parseInt(sku.replace(/\D/g, ""), 10) || seedCounter);
    const image_url = PEXELS_PHOTO_IDS[c.cat]
      ? pexelsPhotoUrl(c.cat, seedNum)
      : svgPlaceholderDataUri(c.cat, title, seedNum);
    products.push({
      sku,
      title,
      image_url,
      price_wholesale_krw: krw,
      price_retail_usdc,
      stock,
      category: c.cat,
      tags,
      size_options,
      vendor,
      description_snippet: `Curated ${c.cat} from Dongdaemun wholesale. Style: ${tags.join(", ")}.`,
    });
  }
}

writeFileSync(OUT, JSON.stringify(products, null, 2));
console.log(`wrote ${products.length} products to ${OUT}`);
