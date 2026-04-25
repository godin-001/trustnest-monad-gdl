"use client";

import { useAccount } from "wagmi";
import { BookingCard } from "../../components/BookingCard";
import { NetworkGuard } from "../../components/NetworkGuard";
import {
  bookingsForHost,
  useAllBookings,
} from "../../lib/useBookings";
import { HAS_CONTRACT } from "../../lib/contract";
import { ConnectButton } from "@rainbow-me/rainbowkit";

export default function HostPage() {
  const { address } = useAccount();
  const { bookings, loading, refresh } = useAllBookings();

  const mine = bookingsForHost(bookings, address);
  const incoming = mine.filter((b) => b.status === 1);
  const accepted = mine.filter((b) => b.status === 2);
  const inFlight = mine.filter((b) => b.status === 4);
  const closed = mine.filter((b) => [3, 5, 6].includes(b.status));

  return (
    <div className="pt-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Host panel</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Review incoming requests, accept or reject them, and watch funded
          bookings roll into review.
        </p>
      </div>

      <NetworkGuard />

      {!HAS_CONTRACT && (
        <div className="nest-card border-nest-warn/40">
          <div className="text-nest-warn font-medium">Demo mode</div>
          <p className="text-sm text-zinc-300 mt-1">
            No contract address configured — there are no on-chain requests to
            list. Deploy the contract and set{" "}
            <code>NEXT_PUBLIC_ESCROW_ADDRESS</code> to enable this view.
          </p>
        </div>
      )}

      {!address && HAS_CONTRACT && (
        <div className="nest-card flex items-center justify-between">
          <div>
            <div className="font-medium text-white">Connect to see your requests</div>
            <p className="text-sm text-zinc-400">
              We list bookings where the connected address is the host.
            </p>
          </div>
          <ConnectButton accountStatus="address" />
        </div>
      )}

      {address && HAS_CONTRACT && (
        <>
          <div className="flex items-center justify-between">
            <div className="text-sm text-zinc-400">
              {loading ? "Loading bookings…" : `${mine.length} bookings for this host.`}
            </div>
            <button className="nest-btn-secondary" onClick={refresh}>
              Refresh
            </button>
          </div>
          <Section title="Incoming requests" items={incoming} empty="No pending requests." />
          <Section title="Accepted (awaiting funding)" items={accepted} empty="Nothing accepted yet." />
          <Section title="In progress" items={inFlight} empty="No funded bookings yet." />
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
  items: ReturnType<typeof bookingsForHost>;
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
