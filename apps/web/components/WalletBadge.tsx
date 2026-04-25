"use client";

import { useEffect, useRef, useState } from "react";

export interface WalletInfo {
  address: string;
  network: string;
  usdc_balance: number;
  mode: "live" | "eoa" | "demo";
}

function fmtBalance(n: number): string {
  if (n >= 1) return n.toFixed(4);
  return n.toFixed(6);
}

export function WalletBadge() {
  const [info, setInfo] = useState<WalletInfo | null>(null);
  const [animate, setAnimate] = useState<"up" | "down" | null>(null);
  const [faucetState, setFaucetState] = useState<"idle" | "claiming" | "ok" | "err">("idle");
  const [faucetMsg, setFaucetMsg] = useState<string | null>(null);
  const prevBalance = useRef<number | null>(null);

  const tick = async () => {
    try {
      const res = await fetch("/api/buyer/wallet", { cache: "no-store" });
      if (!res.ok) return;
      const next = (await res.json()) as WalletInfo;
      if (prevBalance.current !== null) {
        if (next.usdc_balance < prevBalance.current) setAnimate("down");
        else if (next.usdc_balance > prevBalance.current) setAnimate("up");
        if (next.usdc_balance !== prevBalance.current) {
          setTimeout(() => setAnimate(null), 1100);
        }
      }
      prevBalance.current = next.usdc_balance;
      setInfo(next);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    let stop = false;
    const wrapped = () => {
      if (stop) return;
      tick();
    };
    wrapped();
    const iv = setInterval(wrapped, 3000);
    return () => {
      stop = true;
      clearInterval(iv);
    };
  }, []);

  const claimFaucet = async () => {
    if (!info) return;
    setFaucetState("claiming");
    setFaucetMsg(null);
    try {
      const r = await fetch("/api/buyer/faucet", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ address: info.address, token: "usdc" }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        setFaucetState("err");
        setFaucetMsg(j?.error ?? `HTTP ${r.status}`);
        return;
      }
      setFaucetState("ok");
      setFaucetMsg(j?.tx_hash ? `+1 USDC · ${j.tx_hash.slice(0, 10)}…` : "claimed");
      // Force a few quick refreshes so balance update is snappy.
      tick();
      setTimeout(tick, 2000);
      setTimeout(tick, 5000);
      setTimeout(() => setFaucetState("idle"), 5000);
    } catch (e) {
      setFaucetState("err");
      setFaucetMsg((e as Error).message);
    }
  };

  if (!info) {
    return (
      <div className="wallet" title="loading wallet…">
        <span className="dot demo" />
        <span>loading wallet…</span>
      </div>
    );
  }
  const short = `${info.address.slice(0, 6)}…${info.address.slice(-4)}`;
  const isLive = info.mode === "live" || info.mode === "eoa";
  const modeLabel =
    info.mode === "eoa" ? "EOA" : info.mode === "live" ? "LIVE" : "DEMO";
  return (
    <div className="wallet" title={info.address}>
      <span className={`dot ${!isLive ? "demo" : ""}`} />
      <a
        href={`https://sepolia.basescan.org/address/${info.address}`}
        target="_blank"
        rel="noreferrer"
        style={{ textDecoration: "none", color: "inherit" }}
      >
        <code>{short}</code>
      </a>
      <span className={`balance ${animate ?? ""}`}>
        {fmtBalance(info.usdc_balance)} USDC
      </span>
      <span className={`badge ${isLive ? "green" : "yellow"}`}>{modeLabel}</span>
      <button
        className="faucet-btn"
        onClick={claimFaucet}
        disabled={faucetState === "claiming"}
        title="Claim 1 USDC via Coinbase CDP faucet (10/24h)"
        style={{
          marginLeft: 8,
          fontSize: 11,
          padding: "2px 6px",
          background: faucetState === "ok" ? "#13a36b" : faucetState === "err" ? "#a35313" : "#2f3a4a",
          color: "#fff",
          border: 0,
          borderRadius: 4,
          cursor: "pointer",
        }}
      >
        {faucetState === "claiming"
          ? "Claiming…"
          : faucetState === "ok"
            ? "✓ Faucet"
            : faucetState === "err"
              ? "Faucet ✗"
              : "🚰 Faucet"}
      </button>
      {faucetMsg && (
        <span style={{ marginLeft: 6, fontSize: 11, opacity: 0.75 }}>{faucetMsg}</span>
      )}
    </div>
  );
}
