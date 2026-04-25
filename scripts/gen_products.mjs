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

for (const c of CATEGORIES) {
  for (let i = 0; i < c.titles.length; i++) {
    const r = mulberry32(seedCounter++ * 9301);
    const sku = `DDM-${c.code}-${String(i + 1).padStart(3, "0")}`;
    const title = c.titles[i];
    const image_url = `https://picsum.photos/seed/${sku}/400/600`;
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
