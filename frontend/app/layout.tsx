import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { Navbar } from "../components/Navbar";

export const metadata: Metadata = {
  title: "TrustNest — decentralized stays on Monad",
  description:
    "TrustNest is a decentralized Airbnb-style escrow for short stays paid in MON. Both sides review, both sides keep their funds safe.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-nest-bg text-zinc-100 antialiased">
        <Providers>
          <Navbar />
          <main className="max-w-5xl mx-auto px-4 pb-24">{children}</main>
          <footer className="max-w-5xl mx-auto px-4 py-8 text-xs text-zinc-500">
            TrustNest MVP · Built for MonadGDL · Native MON · Chain id 10143
          </footer>
        </Providers>
      </body>
    </html>
  );
}
