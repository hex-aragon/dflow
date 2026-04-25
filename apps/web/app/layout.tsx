import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "StyleAgent — On-chain AI Shopper",
  description: "Flock.io × Virtuals ACP × x402 × Base Sepolia",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
