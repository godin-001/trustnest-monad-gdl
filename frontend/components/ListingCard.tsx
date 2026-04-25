import Link from "next/link";
import type { Listing } from "../lib/mockListings";
import { shortAddr } from "../lib/format";

export function ListingCard({ listing }: { listing: Listing }) {
  return (
    <Link
      href={`/listings/${listing.id}`}
      className="nest-card hover:border-nest-accent transition-colors block"
    >
      <div className="flex items-start gap-4">
        <div className="text-5xl">{listing.imageEmoji}</div>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-white">{listing.title}</h3>
            <span className="text-sm text-nest-accent2">
              {listing.pricePerNightMon} MON / night
            </span>
          </div>
          <div className="text-sm text-zinc-400">
            {listing.city}, {listing.country}
          </div>
          <div className="mt-3 flex flex-wrap gap-1">
            {listing.amenities.slice(0, 4).map((a) => (
              <span key={a} className="nest-pill">
                {a}
              </span>
            ))}
          </div>
          <div className="mt-3 text-xs text-zinc-500">
            Host {listing.hostHandle} · {shortAddr(listing.hostAddress)}
          </div>
        </div>
      </div>
    </Link>
  );
}
