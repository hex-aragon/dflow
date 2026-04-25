export const dynamic = "force-dynamic";

export default function BuyerHome() {
  const webUrl = process.env.WEB_URL ?? "http://localhost:3000";
  return (
    <main style={{ padding: 32, maxWidth: 720, margin: "0 auto" }}>
      <h1 style={{ margin: 0, fontSize: 28 }}>🛍 StyleAgent Buyer</h1>
      <p style={{ color: "#9ca3af", marginTop: 6 }}>
        Background agent — open <a href={webUrl} style={{ color: "#60a5fa" }}>{webUrl}</a> for the demo UI.
      </p>
      <div style={{ marginTop: 24, padding: 16, border: "1px solid #1f2937", borderRadius: 8, background: "#0f1117" }}>
        <div style={{ fontSize: 12, color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1 }}>Endpoints</div>
        <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 14 }}>
          <li><code>POST /api/chat</code> — SSE stream: intent → sellers → quotes</li>
          <li><code>POST /api/accept</code> — settle + order</li>
          <li><code>GET /api/wallet</code> — address, USDC balance, mode</li>
          <li><code>GET /api/agents</code> — known seller registry snapshot</li>
        </ul>
      </div>
    </main>
  );
}
