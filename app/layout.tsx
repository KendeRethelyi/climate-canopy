import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Climate Canopy | Personal climate ledger",
  description: "Estimate your carbon footprint, track climate contributions, explore policy pathways, and take civic action.",
  other: {
    "codex-preview": "development",
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
