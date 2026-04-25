"use client";

import { FormEvent, useRef, useState } from "react";

export interface ChatMessage {
  id: number;
  who: "user" | "agent" | "sys";
  text: string;
}

// Three carefully chosen demo presets — click order is the recommended demo flow.
// 1) Cross-border (Scenario H) — headline. Fires US/JP/FR sellers + best_route.
// 2) Korean shirt (Scenario A/G) — safe negotiation workhorse. Fallback if H drifts.
// 3) English hoodie (Scenario D/E) — multilingual + category jump in one click.
const PRESETS = [
  "파란 반팔 셔츠 50달러 이하 M 미국 일본 프랑스 다 비교해줘",
  "미니멀 오피스 셔츠 40달러 이하 M 사이즈",
  "minimal black hoodie under $45 size M",
];

export function ChatPanel({
  busy,
  onSubmit,
  messages,
}: {
  busy: boolean;
  onSubmit: (text: string) => void;
  messages: ChatMessage[];
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [value, setValue] = useState("");

  const handle = (e: FormEvent) => {
    e.preventDefault();
    const t = value.trim();
    if (!t || busy) return;
    onSubmit(t);
    setValue("");
  };

  const usePreset = (s: string) => {
    setValue(s);
    inputRef.current?.focus();
  };

  return (
    <div className="chat">
      <div className="chat-head">
        <h2>Chat with StyleAgent</h2>
        <span className="badge gray">{messages.length} turns</span>
      </div>
      <div className="chat-body">
        {messages.length === 0 && (
          <div className="bubble sys">
            Hi. Tell me what you're shopping for — Korean or English both work.<br />
            Try a preset ↓ or type your own.
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`bubble ${m.who}`}>
            {m.text}
          </div>
        ))}
        {busy && <div className="bubble sys">Agents are negotiating…</div>}
      </div>
      <div className="preset-row">
        {PRESETS.map((p) => (
          <button key={p} type="button" onClick={() => usePreset(p)} disabled={busy}>
            {p}
          </button>
        ))}
      </div>
      <form className="chat-input" onSubmit={handle}>
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={busy}
          placeholder="e.g. 미니멀 오피스 셔츠 40달러 이하 M 사이즈"
        />
        <button type="submit" disabled={busy || value.trim().length === 0}>
          Send
        </button>
      </form>
    </div>
  );
}
