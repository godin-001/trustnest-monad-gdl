"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useReadContract } from "wagmi";
import { ESCROW_ADDRESS, HAS_CONTRACT, escrowAbi, type Booking } from "../../../lib/contract";
import {
  formatDate,
  formatDateTime,
  formatMon,
  shortAddr,
} from "../../../lib/format";
import { StatusBadge } from "../../../components/StatusBadge";
import { BookingActions } from "../../../components/BookingActions";
import { NetworkGuard } from "../../../components/NetworkGuard";
import { explorerAddressUrl } from "../../../lib/wallet";

export default function BookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [version, setVersion] = useState(0);

  const { data, isLoading, refetch } = useReadContract({
    abi: escrowAbi,
    address: ESCROW_ADDRESS || undefined,
    functionName: "getBooking",
    args: [BigInt(id)],
    query: { enabled: HAS_CONTRACT && !!id },
  });

  useEffect(() => {
    refetch();
  }, [version, refetch]);

  if (!HAS_CONTRACT) {
    return (
      <div className="pt-10">
        <h1 className="text-2xl font-semibold text-white">Booking #{id}</h1>
        <div className="nest-card mt-4 border-nest-warn/40">
          <div className="text-nest-warn font-medium">Demo mode</div>
          <p className="text-sm text-zinc-300 mt-1">
            No contract address configured. Set{" "}
            <code>NEXT_PUBLIC_ESCROW_ADDRESS</code> to view real bookings.
          </p>
        </div>
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="pt-10 text-zinc-400">
        Loading booking #{id}…
      </div>
    );
  }

  const raw = data as any;
  const b: Booking = {
    id: BigInt(id),
    traveler: raw.traveler,
    host: raw.host,
    startDate: raw.startDate,
    endDate: raw.endDate,
    reviewDeadline: raw.reviewDeadline,
    amount: raw.amount,
    metadataHash: raw.metadataHash,
    travelerReviewHash: raw.travelerReviewHash,
    hostReviewHash: raw.hostReviewHash,
    status: Number(raw.status),
  };

  if (b.status === 0) {
    return (
      <div className="pt-10">
        <h1 className="text-2xl font-semibold text-white">Booking not found</h1>
        <Link className="nest-btn-secondary mt-4" href="/listings">
          Back to listings
        </Link>
      </div>
    );
  }

  return (
    <div className="pt-8 space-y-6">
      <NetworkGuard />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-white">
          Booking #{b.id.toString()}
        </h1>
        <StatusBadge status={b.status} />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Detail label="Traveler" value={shortAddr(b.traveler)} link={explorerAddressUrl(b.traveler)} />
        <Detail label="Host" value={shortAddr(b.host)} link={explorerAddressUrl(b.host)} />
        <Detail label="Check-in" value={formatDate(b.startDate)} />
        <Detail label="Check-out" value={formatDate(b.endDate)} />
        <Detail label="Amount" value={formatMon(b.amount)} />
        <Detail
          label="Review deadline"
          value={
            b.reviewDeadline === 0n ? "—" : formatDateTime(b.reviewDeadline)
          }
        />
        <DetailMono label="Metadata hash" value={b.metadataHash} />
        <DetailMono label="Traveler review hash" value={b.travelerReviewHash} />
        <DetailMono label="Host review hash" value={b.hostReviewHash} />
      </div>

      <div className="nest-card">
        <h2 className="font-medium text-white mb-3">Actions</h2>
        <BookingActions
          booking={b}
          onChanged={() => setVersion((v) => v + 1)}
        />
      </div>
    </div>
  );
}

function Detail({
  label,
  value,
  link,
}: {
  label: string;
  value: string;
  link?: string;
}) {
  return (
    <div className="nest-card">
      <div className="text-xs uppercase tracking-wider text-zinc-500">
        {label}
      </div>
      <div className="text-white mt-1">
        {link ? (
          <a
            className="hover:text-nest-accent"
            target="_blank"
            rel="noopener noreferrer"
            href={link}
          >
            {value} ↗
          </a>
        ) : (
          value
        )}
      </div>
    </div>
  );
}

function DetailMono({ label, value }: { label: string; value: string }) {
  return (
    <div className="nest-card">
      <div className="text-xs uppercase tracking-wider text-zinc-500">
        {label}
      </div>
      <code className="block mt-1 text-xs text-zinc-300 break-all">{value}</code>
    </div>
  );
}
