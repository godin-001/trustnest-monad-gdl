"use client";

import Link from "next/link";
import { ConnectButton } from "@rainbow-me/rainbowkit";

const links = [
  { href: "/", label: "Home" },
  { href: "/listings", label: "Listings" },
  { href: "/host", label: "Host panel" },
  { href: "/traveler", label: "My trips" },
];

export function Navbar() {
  return (
    <header className="border-b border-nest-border bg-nest-bg/80 backdrop-blur sticky top-0 z-30">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="font-semibold text-white tracking-tight">
            <span className="text-nest-accent">⌂</span> TrustNest
          </Link>
          <nav className="hidden sm:flex items-center gap-4 text-sm text-zinc-400">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="hover:text-white transition-colors"
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
        <ConnectButton
          accountStatus="address"
          chainStatus="icon"
          showBalance={false}
        />
      </div>
    </header>
  );
}
