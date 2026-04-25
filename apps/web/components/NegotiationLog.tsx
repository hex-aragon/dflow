"use client";

import { useEffect, useRef } from "react";

export interface LogEntry {
  id: number;
  kind:
    | "intent"
    | "sellers"
    | "rfq"
    | "quote"
    | "nomatch"
    | "pay"
    | "success"
    | "error"
    | "muted";
  text: string;
}

export function NegotiationLog({ lines }: { lines: LogEntry[] }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: "smooth" });
  }, [lines.length]);

  return (
    <div className="terminal">
      <div className="terminal-head">
        <span>A2A negotiation log</span>
        <span>{lines.length} events</span>
      </div>
      <div ref={ref} className="terminal-body">
        {lines.length === 0 ? (
          <div className="line muted">// waiting for the shopper's request…</div>
        ) : (
          lines.map((l) => (
            <div key={l.id} className={`line ${l.kind}`}>
              {l.text}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
