import type { ReactNode } from "react";

export const metadata = {
  title: "StyleAgent Buyer",
  description: "On-chain AI personal shopper, powered by Flock.io + Base.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "-apple-system, Segoe UI, sans-serif", background: "#0b0b0f", color: "#e5e7eb" }}>
        {children}
      </body>
    </html>
  );
}
