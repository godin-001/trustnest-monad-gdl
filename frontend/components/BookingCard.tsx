"use client";

import Link from "next/link";
import { Booking } from "../lib/contract";
import { formatDate, formatMon, shortAddr } from "../lib/format";
import { StatusBadge } from "./StatusBadge";

export function BookingCard({ b }: { b: Booking }) {
  return (
    <Link
      href={`/booking/${b.id}`}
      className="nest-card block hover:border-nest-accent transition-colors"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-zinc-500">Booking #{b.id.toString()}</span>
        <StatusBadge status={b.status} />
      </div>
      <div className="text-sm text-zinc-300">
        {formatDate(b.startDate)} → {formatDate(b.endDate)}
      </div>
      <div className="text-sm text-white font-medium mt-1">
        {formatMon(b.amount)}
      </div>
      <div className="mt-3 text-xs text-zinc-500 space-y-0.5">
        <div>Traveler: {shortAddr(b.traveler)}</div>
        <div>Host: {shortAddr(b.host)}</div>
      </div>
    </Link>
  );
}
