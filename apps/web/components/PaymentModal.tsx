"use client";

export interface PaymentTrace {
  accepted?: boolean;
  x402_challenge?: {
    amount_usdc: number;
    pay_to: string;
    nonce: string;
    resource: string;
  };
  payment_initiated?: boolean;
  payment_confirmed?: {
    tx_hash: string;
    explorer_url: string;
    amount_usdc: number;
    from: string;
    to: string;
    block_number?: number;
    mode: "live" | "demo";
  };
  order_created?: {
    order_id: string;
    order_number: number;
    ems_tracking: string;
    estimated_delivery_days: number;
  };
  error?: string;
}

function StepRow({
  state,
  title,
  sub,
}: {
  state: "wait" | "live" | "ok" | "err";
  title: string;
  sub?: React.ReactNode;
}) {
  const icoClass = state === "ok" ? "ok" : state === "live" ? "live" : state === "err" ? "ok" : "wait";
  const glyph = state === "ok" ? "✓" : state === "err" ? "!" : state === "live" ? "…" : "·";
  return (
    <div className="step">
      <div className={`ico ${icoClass}`}>{glyph}</div>
      <div className="body">
        <div className="t">{title}</div>
        {sub && <div className="s">{sub}</div>}
      </div>
    </div>
  );
}

export function PaymentModal({
  open,
  trace,
  onClose,
  onViewEmail,
}: {
  open: boolean;
  trace: PaymentTrace;
  onClose: () => void;
  onViewEmail?: () => void;
}) {
  if (!open) return null;
  const tx = trace.payment_confirmed;
  const basescan = tx?.explorer_url;
  const hasOrder = Boolean(trace.order_created);

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Settling with the winning seller</h2>
          <button className="close" onClick={onClose} aria-label="close">×</button>
        </div>
        <div className="modal-body">
          <StepRow
            state={trace.accepted ? "ok" : "live"}
            title="Buyer agent picked the quote"
            sub="Ranking: price × style match × stock × ship speed"
          />
          <StepRow
            state={
              trace.x402_challenge ? "ok" : trace.accepted ? "live" : "wait"
            }
            title="Seller issues HTTP 402 payment challenge"
            sub={
              trace.x402_challenge ? (
                <span>
                  <code>pay {trace.x402_challenge.amount_usdc} USDC → {trace.x402_challenge.pay_to.slice(0, 10)}…</code>
                </span>
              ) : (
                "waiting for /api/order to respond with 402…"
              )
            }
          />
          <StepRow
            state={
              tx ? "ok" : trace.payment_initiated ? "live" : trace.x402_challenge ? "live" : "wait"
            }
            title="Buyer agent signs USDC transfer on Base Sepolia"
            sub={
              tx ? (
                <span>
                  tx {tx.tx_hash.slice(0, 18)}…{tx.tx_hash.slice(-8)} · block {tx.block_number ?? "-"} · mode {tx.mode.toUpperCase()}
                </span>
              ) : trace.payment_initiated ? (
                "Broadcasting to Base Sepolia…"
              ) : (
                "Waiting for challenge…"
              )
            }
          />
          <StepRow
            state={hasOrder ? "ok" : tx ? "live" : "wait"}
            title="Seller receives payment proof → creates order"
            sub={
              trace.order_created ? (
                <span>
                  Order #{trace.order_created.order_number} · EMS {trace.order_created.ems_tracking} · ETA {trace.order_created.estimated_delivery_days}d
                </span>
              ) : tx ? (
                "Retrying POST /api/order with x-payment-tx header…"
              ) : (
                "pending"
              )
            }
          />

          {trace.error && (
            <div style={{ background: "#fef2f2", color: "#b91c1c", padding: 10, borderRadius: 6, fontSize: 13 }}>
              {trace.error}
            </div>
          )}
        </div>
        <div className="modal-foot">
          {onViewEmail && hasOrder && (
            <button
              style={{
                background: "white",
                border: "1px solid #e5e7eb",
                borderRadius: 8,
                padding: "10px 14px",
                fontWeight: 600,
                fontSize: 13,
                cursor: "pointer",
              }}
              onClick={onViewEmail}
            >
              View confirmation email
            </button>
          )}
          {basescan ? (
            <a className="basescan" href={basescan} target="_blank" rel="noreferrer">
              View on BaseScan →
            </a>
          ) : (
            <a className="basescan disabled" href="#">View on BaseScan →</a>
          )}
        </div>
      </div>
    </div>
  );
}
