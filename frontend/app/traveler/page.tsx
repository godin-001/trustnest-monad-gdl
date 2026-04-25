"use client";

import { useAccount } from "wagmi";
import { BookingCard } from "../../components/BookingCard";
import { NetworkGuard } from "../../components/NetworkGuard";
import {
  bookingsForTraveler,
  useAllBookings,
} from "../../lib/useBookings";
import { HAS_CONTRACT } from "../../lib/contract";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import Link from "next/link";

export default function TravelerPage() {
  const { address } = useAccount();
  const { bookings, loading, refresh } = useAllBookings();

  const mine = bookingsForTraveler(bookings, address);
  const accepted = mine.filter((b) => b.status === 2);
  const requested = mine.filter((b) => b.status === 1);
  const funded = mine.filter((b) => b.status === 4);
  const closed = mine.filter((b) => [3, 5, 6].includes(b.status));

  return (
    <div className="pt-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">My trips</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Bookings you&rsquo;ve created as a traveler.
          </p>
        </div>
        <Link className="nest-btn-secondary" href="/listings">
          + New booking
        </Link>
      </div>

      <NetworkGuard />

      {!HAS_CONTRACT && (
        <div className="nest-card border-nest-warn/40">
          <div className="text-nest-warn font-medium">Demo mode</div>
          <p className="text-sm text-zinc-300 mt-1">
            No contract address configured. Set{" "}
            <code>NEXT_PUBLIC_ESCROW_ADDRESS</code> to see your real bookings.
          </p>
        </div>
      )}

      {!address && HAS_CONTRACT && (
        <div className="nest-card flex items-center justify-between">
          <div>
            <div className="font-medium text-white">Connect to see your trips</div>
            <p className="text-sm text-zinc-400">
              We list bookings where the connected address is the traveler.
            </p>
          </div>
          <ConnectButton accountStatus="address" />
        </div>
      )}

      {address && HAS_CONTRACT && (
        <>
          <div className="flex items-center justify-between">
            <div className="text-sm text-zinc-400">
              {loading ? "Loading bookings…" : `${mine.length} trips for this address.`}
            </div>
            <button className="nest-btn-secondary" onClick={refresh}>
              Refresh
            </button>
          </div>
          <Section title="Awaiting host response" items={requested} empty="No requests pending." />
          <Section title="Ready to fund" items={accepted} empty="Nothing to fund right now." />
          <Section title="Funded / awaiting reviews" items={funded} empty="No funded trips yet." />
          <Section title="Closed" items={closed} empty="Nothing closed yet." />
        </>
      )}
    </div>
  );
}

function Section({
  title,
  items,
  empty,
}: {
  title: string;
  items: ReturnType<typeof bookingsForTraveler>;
  empty: string;
}) {
  return (
    <div>
      <h2 className="text-sm uppercase tracking-wider text-zinc-500 mb-2">
        {title}
      </h2>
      {items.length === 0 ? (
        <div className="text-sm text-zinc-500">{empty}</div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {items.map((b) => (
            <BookingCard key={b.id.toString()} b={b} />
          ))}
        </div>
      )}
    </div>
  );
}
