"use client";

import { FormEvent, useRef, useState } from "react";

export interface ChatMessage {
  id: number;
  who: "user" | "agent" | "sys";
  text: string;
}

const PRESETS = [
  // 🌍 Cross-border global search (highlights US/JP/FR sellers + landed cost)
  "파란 반팔 셔츠 50달러 이하 M 미국 일본 프랑스 다 비교해줘",
  "minimal black tee under $45 size M — best global route",
  "summer linen dress under 90 usdc — compare US/JP/FR shipping",
  // 한국어
  "미니멀 오피스 셔츠 40달러 이하 M 사이즈",
  "여름 린넨 셔츠 베이지 60달러 이하",
  "스트릿 오버사이즈 블랙 후디 70달러 이하 L",
  "포멀 정장 자켓 150달러 이하 M",
  "베이지 와이드 슬랙스 50달러 이하 L",
  "페미닌 미디 원피스 80달러 이하 S",
  // English
  "minimal black hoodie under 45 usdc size M",
  "casual summer dress under 80 usdc size S",
  "street oversized white tee under 30 usdc size L",
  "office wide-leg pants beige under 60 usdc size M",
  "winter wool coat black under 200 usdc size L",
  "minimal accessory bag under 35 usdc",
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
