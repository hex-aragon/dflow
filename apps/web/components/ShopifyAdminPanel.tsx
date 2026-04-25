"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export interface ShopifyOrderVM {
  order_id: string;
  order_number: number;
  sku: string;
  title: string;
  image_url: string;
  price_usdc: number;
  size: string;
  tx_hash: string;
  explorer_url: string;
  ems_tracking: string;
  buyer_email_mask: string;
  status: "Processing" | "In Transit" | "Delivered";
  created_at: string;
  inventoryDecremented?: boolean;
  emailSent?: boolean;
  labelCreated?: boolean;
  inTransit?: boolean;
}

export function ShopifyAdminPanel({
  streamUrl,
  onViewEmail,
}: {
  streamUrl: string;
  onViewEmail: (orderId: string) => void;
}) {
  const [orders, setOrders] = useState<ShopifyOrderVM[]>([]);
  const [connected, setConnected] = useState(false);
  const pingRef = useRef(0);

  useEffect(() => {
    const es = new EventSource(streamUrl);
    es.addEventListener("hello", () => setConnected(true));
    es.addEventListener("ping", (e) => {
      pingRef.current += 1;
      void e; // keep connection warm; no UI impact
    });
    es.addEventListener("order:snapshot", (e) => {
      try {
        const o = JSON.parse((e as MessageEvent).data) as ShopifyOrderVM;
        setOrders((cur) => (cur.some((x) => x.order_id === o.order_id) ? cur : [o, ...cur]));
      } catch {
        /* ignore */
      }
    });
    es.addEventListener("order:created", (e) => {
      try {
        const o = JSON.parse((e as MessageEvent).data) as ShopifyOrderVM;
        setOrders((cur) => [o, ...cur].slice(0, 20));
      } catch {
        /* ignore */
      }
    });
    es.addEventListener("email:sent", (e) => {
      try {
        const d = JSON.parse((e as MessageEvent).data) as { order_id: string };
        setOrders((cur) => cur.map((o) => (o.order_id === d.order_id ? { ...o, emailSent: true } : o)));
      } catch {
        /* ignore */
      }
    });
    es.addEventListener("inventory:decremented", (e) => {
      try {
        const d = JSON.parse((e as MessageEvent).data) as { order_id: string };
        setOrders((cur) =>
          cur.map((o) => (o.order_id === d.order_id ? { ...o, inventoryDecremented: true } : o)),
        );
      } catch {
        /* ignore */
      }
    });
    es.addEventListener("shipping:label_created", (e) => {
      try {
        const d = JSON.parse((e as MessageEvent).data) as { order_id: string };
        setOrders((cur) =>
          cur.map((o) => (o.order_id === d.order_id ? { ...o, labelCreated: true } : o)),
        );
      } catch {
        /* ignore */
      }
    });
    es.addEventListener("order:in_transit", (e) => {
      try {
        const d = JSON.parse((e as MessageEvent).data) as { order_id: string };
        setOrders((cur) =>
          cur.map((o) =>
            o.order_id === d.order_id ? { ...o, inTransit: true, status: "In Transit" } : o,
          ),
        );
      } catch {
        /* ignore */
      }
    });
    es.onerror = () => setConnected(false);
    return () => es.close();
  }, [streamUrl]);

  const lastCreatedAt = useMemo(() => orders[0]?.created_at, [orders]);

  return (
    <div className="shopify">
      <div className="shopify-head">
        <div className="logo">Shopify · DDM Vendor Admin</div>
        <div className="env">{connected ? "🟢 live" : "⚪ connecting…"}</div>
      </div>
      <div className="shopify-sub">
        <span className="dot" />
        <span>
          Orders today: <b>{orders.length}</b>
          {lastCreatedAt && <span> · last {new Date(lastCreatedAt).toLocaleTimeString()}</span>}
        </span>
      </div>
      <div className="orders">
        {orders.length === 0 && (
          <div style={{ padding: 20, color: "var(--ink-muted)", fontSize: 13, textAlign: "center" }}>
            No orders yet. Complete a purchase to see the Shopify cascade light up here.
          </div>
        )}
        {orders.map((o) => (
          <div key={o.order_id} className="order">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={o.image_url} alt={o.title} />
            <div className="details">
              <div className="id">#{o.order_number} · {o.order_id}</div>
              <div className="title">{o.title}</div>
              <div className="row">
                <span>Size {o.size}</span>
                <span>·</span>
                <span>{o.price_usdc.toFixed(2)} USDC</span>
                <span>·</span>
                <span>{o.buyer_email_mask}</span>
              </div>
              <div className="row">
                <span>
                  tx:{" "}
                  <a href={o.explorer_url} target="_blank" rel="noreferrer">
                    {o.tx_hash.slice(0, 10)}…{o.tx_hash.slice(-6)}
                  </a>
                </span>
                <span>·</span>
                <span>EMS {o.ems_tracking}</span>
              </div>
              <div className="chips">
                <span className="chip blue">✓ paid in USDC</span>
                {o.emailSent ? <span className="chip ok">✉ email sent</span> : <span className="chip warn">✉ pending</span>}
                {o.inventoryDecremented ? <span className="chip ok">📦 inventory -1</span> : <span className="chip warn">📦 pending</span>}
                {o.labelCreated ? <span className="chip ok">🚚 label printed</span> : <span className="chip warn">🚚 pending</span>}
                <span className={`chip ${o.inTransit ? "blue" : "warn"}`}>
                  {o.status}
                </span>
                <button
                  style={{
                    marginLeft: "auto",
                    background: "transparent",
                    border: "1px solid var(--border)",
                    borderRadius: 999,
                    padding: "2px 8px",
                    fontSize: 10,
                    cursor: "pointer",
                  }}
                  onClick={() => onViewEmail(o.order_id)}
                >
                  view email →
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
