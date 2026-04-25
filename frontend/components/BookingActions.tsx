"use client";

import { useEffect, useState } from "react";
import { useAccount, useWaitForTransactionReceipt, useWriteContract } from "wagmi";
import { ESCROW_ADDRESS, escrowAbi, type Booking } from "../lib/contract";
import { hashJson } from "../lib/hashes";
import { TxLink } from "./TxLink";
import { TARGET_CHAIN_ID } from "../lib/wallet";

type Action =
  | { kind: "accept" }
  | { kind: "reject" }
  | { kind: "fund" }
  | { kind: "release" }
  | { kind: "refund" }
  | { kind: "review"; rating: number; comment: string };

function ReviewForm({
  onSubmit,
  disabled,
}: {
  onSubmit: (rating: number, comment: string) => void;
  disabled: boolean;
}) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-sm">
        <span className="text-zinc-400">Rating</span>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            className={`h-7 w-7 rounded-full border ${
              n <= rating
                ? "bg-nest-accent border-nest-accent text-white"
                : "border-nest-border text-zinc-400"
            }`}
            onClick={() => setRating(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <textarea
        className="nest-input min-h-[80px]"
        placeholder="Tell the other side how it went…"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      <button
        className="nest-btn-primary"
        onClick={() => onSubmit(rating, comment)}
        disabled={disabled || comment.trim().length === 0}
      >
        Submit review
      </button>
    </div>
  );
}

export function BookingActions({
  booking,
  onChanged,
}: {
  booking: Booking;
  onChanged?: () => void;
}) {
  const { address, chainId } = useAccount();
  const { writeContractAsync, isPending } = useWriteContract();
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const { isLoading: isMining, isSuccess: mined } = useWaitForTransactionReceipt(
    { hash: txHash }
  );

  const wrongChain = !!address && chainId !== TARGET_CHAIN_ID;

  const isTraveler =
    !!address && booking.traveler.toLowerCase() === address.toLowerCase();
  const isHost =
    !!address && booking.host.toLowerCase() === address.toLowerCase();
  const isParty = isTraveler || isHost;

  const status = booking.status;
  const now = Math.floor(Date.now() / 1000);
  const stayEnded = now >= Number(booking.endDate);
  const windowExpired =
    booking.reviewDeadline > 0n && now > Number(booking.reviewDeadline);

  const travelerReviewed =
    booking.travelerReviewHash !==
    "0x0000000000000000000000000000000000000000000000000000000000000000";
  const hostReviewed =
    booking.hostReviewHash !==
    "0x0000000000000000000000000000000000000000000000000000000000000000";

  const busy = isPending || isMining;

  async function run(action: Action) {
    if (!ESCROW_ADDRESS) {
      setErrMsg("Contract address not configured. Set NEXT_PUBLIC_ESCROW_ADDRESS.");
      return;
    }
    setErrMsg(null);
    try {
      let hash: `0x${string}`;
      switch (action.kind) {
        case "accept":
          hash = await writeContractAsync({
            abi: escrowAbi,
            address: ESCROW_ADDRESS,
            functionName: "acceptBooking",
            args: [booking.id],
          });
          break;
        case "reject":
          hash = await writeContractAsync({
            abi: escrowAbi,
            address: ESCROW_ADDRESS,
            functionName: "rejectBooking",
            args: [booking.id],
          });
          break;
        case "fund":
          hash = await writeContractAsync({
            abi: escrowAbi,
            address: ESCROW_ADDRESS,
            functionName: "fundBooking",
            args: [booking.id],
            value: booking.amount,
          });
          break;
        case "release":
          hash = await writeContractAsync({
            abi: escrowAbi,
            address: ESCROW_ADDRESS,
            functionName: "releaseFunds",
            args: [booking.id],
          });
          break;
        case "refund":
          hash = await writeContractAsync({
            abi: escrowAbi,
            address: ESCROW_ADDRESS,
            functionName: "refund",
            args: [booking.id],
          });
          break;
        case "review": {
          const reviewHash = hashJson({
            booking: booking.id.toString(),
            reviewer: address,
            rating: action.rating,
            comment: action.comment,
            ts: Date.now(),
          });
          hash = await writeContractAsync({
            abi: escrowAbi,
            address: ESCROW_ADDRESS,
            functionName: "submitReview",
            args: [booking.id, reviewHash],
          });
          break;
        }
      }
      setTxHash(hash);
    } catch (e: any) {
      setErrMsg(e?.shortMessage || e?.message || "Transaction failed");
    }
  }

  // Notify parent on confirmation so it can refetch.
  useEffect(() => {
    if (mined && txHash) {
      onChanged?.();
      setTxHash(undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mined]);

  if (!address) {
    return (
      <div className="text-sm text-zinc-400">
        Connect a wallet to interact with this booking.
      </div>
    );
  }

  if (wrongChain) {
    return (
      <div className="text-sm text-nest-warn">
        Switch to Monad Testnet to interact.
      </div>
    );
  }

  if (!isParty && status !== 4 /* Funded */) {
    return (
      <div className="text-sm text-zinc-500">
        You&rsquo;re not part of this booking — only the traveler or host can act
        on it (release / refund are open to anyone once they&rsquo;re unlocked).
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Host actions on Requested */}
      {status === 1 && isHost && (
        <div className="flex gap-2">
          <button
            className="nest-btn-primary"
            disabled={busy}
            onClick={() => run({ kind: "accept" })}
          >
            Accept request
          </button>
          <button
            className="nest-btn-secondary"
            disabled={busy}
            onClick={() => run({ kind: "reject" })}
          >
            Reject
          </button>
        </div>
      )}

      {/* Traveler funds on Accepted */}
      {status === 2 && isTraveler && (
        <button
          className="nest-btn-primary"
          disabled={busy}
          onClick={() => run({ kind: "fund" })}
        >
          Fund booking
        </button>
      )}

      {/* Funded: reviews + release/refund */}
      {status === 4 && (
        <div className="space-y-3">
          {!stayEnded && (
            <div className="text-sm text-zinc-400">
              Reviews open after the stay ends.
            </div>
          )}
          {stayEnded && isTraveler && !travelerReviewed && (
            <div className="rounded-xl border border-nest-border p-4">
              <div className="font-medium text-white mb-2">
                Your review (host)
              </div>
              <ReviewForm
                disabled={busy}
                onSubmit={(rating, comment) =>
                  run({ kind: "review", rating, comment })
                }
              />
            </div>
          )}
          {stayEnded && isHost && !hostReviewed && (
            <div className="rounded-xl border border-nest-border p-4">
              <div className="font-medium text-white mb-2">
                Your review (traveler)
              </div>
              <ReviewForm
                disabled={busy}
                onSubmit={(rating, comment) =>
                  run({ kind: "review", rating, comment })
                }
              />
            </div>
          )}
          <div className="flex gap-2 flex-wrap">
            {travelerReviewed && hostReviewed && (
              <button
                className="nest-btn-primary"
                disabled={busy}
                onClick={() => run({ kind: "release" })}
              >
                Release funds to host
              </button>
            )}
            {windowExpired && !(travelerReviewed && hostReviewed) && (
              <button
                className="nest-btn-secondary"
                disabled={busy}
                onClick={() => run({ kind: "refund" })}
              >
                Refund traveler
              </button>
            )}
          </div>
        </div>
      )}

      {(status === 3 || status === 5 || status === 6) && (
        <div className="text-sm text-zinc-500">No further actions — terminal state.</div>
      )}

      {errMsg && (
        <div className="text-sm text-nest-danger break-all">{errMsg}</div>
      )}
      {txHash && (
        <div className="text-xs text-zinc-400 flex items-center gap-2">
          {isMining ? "Confirming…" : mined ? "Confirmed." : "Submitted."}
          <TxLink hash={txHash} />
        </div>
      )}
    </div>
  );
}
