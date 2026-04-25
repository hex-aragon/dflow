import type { ReactNode } from "react";

export const metadata = {
  title: "StyleAgent Seller · DDM Vendor",
  description: "Virtuals ACP + x402 seller agent.",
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
