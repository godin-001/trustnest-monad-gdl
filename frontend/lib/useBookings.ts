"use client";

import { useEffect, useState } from "react";
import { useReadContract, usePublicClient } from "wagmi";
import { ESCROW_ADDRESS, escrowAbi, type Booking } from "./contract";
import type { Address } from "viem";

/**
 * Fetches every booking by iterating from id=1 to nextBookingId-1.
 * Fine for the demo; in production we&rsquo;d index BookingRequested events.
 */
export function useAllBookings() {
  const client = usePublicClient();
  const { data: nextId, refetch: refetchNext } = useReadContract({
    abi: escrowAbi,
    address: ESCROW_ADDRESS || undefined,
    functionName: "nextBookingId",
    query: { enabled: !!ESCROW_ADDRESS },
  });

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!ESCROW_ADDRESS || !client || !nextId) return;
    let cancelled = false;
    const total = Number(nextId) - 1;
    if (total <= 0) {
      setBookings([]);
      return;
    }
    (async () => {
      setLoading(true);
      try {
        const ids = Array.from({ length: total }, (_, i) => BigInt(i + 1));
        const results = await Promise.all(
          ids.map(async (id) => {
            const b = (await client.readContract({
              abi: escrowAbi,
              address: ESCROW_ADDRESS as Address,
              functionName: "getBooking",
              args: [id],
            })) as any;
            return { id, ...b } as Booking;
          })
        );
        if (!cancelled) setBookings(results);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [client, nextId, version]);

  const refresh = () => {
    refetchNext();
    setVersion((v) => v + 1);
  };

  return { bookings, loading, refresh };
}

export function filterBookings(
  bookings: Booking[],
  predicate: (b: Booking) => boolean
) {
  return bookings.filter(predicate);
}

export function bookingsForTraveler(bookings: Booking[], addr?: Address) {
  if (!addr) return [];
  return bookings.filter(
    (b) => b.traveler.toLowerCase() === addr.toLowerCase()
  );
}

export function bookingsForHost(bookings: Booking[], addr?: Address) {
  if (!addr) return [];
  return bookings.filter((b) => b.host.toLowerCase() === addr.toLowerCase());
}
