"use client";

export function EmailDrawer({
  open,
  src,
  onClose,
}: {
  open: boolean;
  src: string | null;
  onClose: () => void;
}) {
  if (!open || !src) return null;
  return (
    <div className="email-drawer">
      <header>
        <div>
          <b style={{ fontSize: 14 }}>📧 Confirmation email preview</b>
          <div style={{ fontSize: 11, color: "var(--ink-muted)", marginTop: 2 }}>
            served live by seller-agent · {src}
          </div>
        </div>
        <button className="close-btn" onClick={onClose} aria-label="close">
          ×
        </button>
      </header>
      <iframe src={src} title="email preview" sandbox="allow-same-origin" />
    </div>
  );
}
