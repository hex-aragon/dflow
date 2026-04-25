import { getMyProducts, SELLER_ID, SELLER_NAME, SELLER_WALLET } from "@/lib/inventory";

export const dynamic = "force-dynamic";

export default function SellerHome() {
  const products = getMyProducts();
  return (
    <main style={{ padding: 32, maxWidth: 960, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
        <h1 style={{ margin: 0, fontSize: 28 }}>🧵 {SELLER_NAME}</h1>
        <span style={{ fontSize: 13, color: "#60a5fa" }}>ACP seller agent · running</span>
      </div>
      <p style={{ color: "#9ca3af", fontSize: 14, marginTop: 8 }}>
        <code>{SELLER_ID}</code> · wallet <code>{SELLER_WALLET}</code>
      </p>
      <div style={{ marginTop: 24, padding: 16, border: "1px solid #1f2937", borderRadius: 8, background: "#0f1117" }}>
        <div style={{ fontSize: 12, color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1 }}>Endpoints</div>
        <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 14 }}>
          <li><code>POST /api/rfq</code> — receive RFQ, respond with QUOTE | NO_MATCH</li>
          <li><code>POST /api/order</code> — x402-gated order intake</li>
          <li><code>GET /api/quote/stream</code> — SSE stream of Shopify lifecycle events</li>
        </ul>
      </div>
      <h2 style={{ marginTop: 32, fontSize: 18 }}>Inventory ({products.length} SKUs)</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 12, marginTop: 12 }}>
        {products.slice(0, 18).map((p) => (
          <div key={p.sku} style={{ border: "1px solid #1f2937", borderRadius: 8, overflow: "hidden", background: "#0f1117" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.image_url} alt={p.title} style={{ width: "100%", height: 180, objectFit: "cover", display: "block" }} />
            <div style={{ padding: 10 }}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{p.title}</div>
              <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 4 }}>
                {p.price_retail_usdc} USDC · stock {p.stock}
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
