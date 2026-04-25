"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export interface QuoteVM {
  quote_id: string;
  sku: string;
  title: string;
  image_url: string;
  price_usdc: number;
  stock: number;
  ship_days: number;
  size: string;
  seller_name: string;
  seller_wallet?: string;
  seller_note?: string;
  score?: number;
  isBest?: boolean;
  negotiated_from?: number;
  match_reason?: string;
  origin_country?: string;
  origin_country_flag?: string;
  customs_fee_usdc?: number;
  shipping_fee_usdc?: number;
  total_landed_cost_usdc?: number;
}

interface ReputationVM {
  interactionCount: number;
  totalVolumeUsdc: number;
  registry_explorer_url: string;
}

function fmtPrice(n: number): string {
  // Show up to 6 decimals so micro-USDC test prices remain readable.
  if (n >= 1) return n.toFixed(2);
  return n.toFixed(6).replace(/0+$/, "").replace(/\.$/, ".0");
}

export function QuoteCard({
  q,
  onBuy,
  disabled,
  buyState,
}: {
  q: QuoteVM;
  onBuy: (quoteId: string) => void;
  disabled?: boolean;
  buyState?: "idle" | "paying" | "confirmed";
}) {
  const [rep, setRep] = useState<ReputationVM | null>(null);
  useEffect(() => {
    if (!q.seller_wallet) return;
    let cancelled = false;
    const load = async () => {
      try {
        const r = await fetch(
          `/api/buyer/reputation?agent=${q.seller_wallet}`,
          { cache: "no-store" },
        );
        if (!r.ok) return;
        const j = await r.json();
        if (!cancelled && j.enabled && j.reputation) setRep(j.reputation);
      } catch {
        /* ignore */
      }
    };
    load();
    const id = setInterval(load, 8000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [q.seller_wallet, buyState]);

  return (
    <div className={`qcard ${q.isBest ? "best" : ""}`}>
      <div className="img">
        {/* Using plain <img> for simpler remote-image handling in demo */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={q.image_url} alt={q.title} />
      </div>
      <div className="meta">
        <div className="title">{q.title}</div>
        <div className="seller">
          {q.origin_country_flag ? `${q.origin_country_flag} ` : ""}
          {q.seller_name} · ships {q.ship_days}d · size {q.size}
        </div>
        <div className="price-row">
          <span className="price">{fmtPrice(q.price_usdc)} USDC</span>
          {typeof q.negotiated_from === "number" && q.negotiated_from > q.price_usdc && (
            <span
              className="strike"
              style={{ marginLeft: 6, opacity: 0.55, textDecoration: "line-through", fontSize: 12 }}
              title="negotiated down from this"
            >
              {fmtPrice(q.negotiated_from)}
            </span>
          )}
          {typeof q.score === "number" && (
            <span className="score">score {q.score.toFixed(2)}</span>
          )}
        </div>
        {q.match_reason && (
          <div className="match-reason" style={{ fontSize: 11, opacity: 0.75, marginTop: 4 }}>
            ✨ {q.match_reason}
          </div>
        )}
        {typeof q.total_landed_cost_usdc === "number" && (
          <div
            className="landed-cost"
            style={{
              fontSize: 11,
              opacity: 0.85,
              marginTop: 4,
              padding: "3px 6px",
              background: "rgba(0,0,0,0.04)",
              borderRadius: 4,
            }}
            title="Item + shipping + customs duty to KR"
          >
            🌍 Landed to KR: <strong>{fmtPrice(q.total_landed_cost_usdc)} USDC</strong>
            {typeof q.shipping_fee_usdc === "number" && (
              <span style={{ opacity: 0.7 }}> · ship {fmtPrice(q.shipping_fee_usdc)}</span>
            )}
            {typeof q.customs_fee_usdc === "number" && (
              <span style={{ opacity: 0.7 }}> · customs {fmtPrice(q.customs_fee_usdc)}</span>
            )}
          </div>
        )}
        {rep && (
          <a
            className="rep-badge"
            href={rep.registry_explorer_url}
            target="_blank"
            rel="noreferrer"
            title="ERC-8004 onchain reputation"
          >
            ⛓ {rep.interactionCount} deals · {fmtPrice(rep.totalVolumeUsdc)} USDC
          </a>
        )}
      </div>
      {q.seller_note && <div className="note">💬 {q.seller_note}</div>}
      <button
        className={`btn-buy ${buyState === "paying" ? "yellow" : ""} ${buyState === "confirmed" ? "green" : ""}`}
        disabled={disabled}
        onClick={() => onBuy(q.quote_id)}
      >
        {buyState === "paying"
          ? "Paying…"
          : buyState === "confirmed"
            ? "✓ Paid — see Shopify"
            : `Buy for ${fmtPrice(q.price_usdc)} USDC`}
      </button>
    </div>
  );
}
