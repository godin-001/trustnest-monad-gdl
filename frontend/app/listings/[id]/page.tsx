"use client";

import { use, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  useAccount,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";
import { parseEther, type Address } from "viem";
import { findListing } from "../../../lib/mockListings";
import { ESCROW_ADDRESS, escrowAbi, HAS_CONTRACT } from "../../../lib/contract";
import { hashJson } from "../../../lib/hashes";
import { dateInputToUnix, todayInputValue } from "../../../lib/format";
import { NetworkGuard } from "../../../components/NetworkGuard";
import { TxLink } from "../../../components/TxLink";
import { TARGET_CHAIN_ID } from "../../../lib/wallet";

export default function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const listing = findListing(id);
  const router = useRouter();
  const { address, chainId } = useAccount();
  const wrongChain = !!address && chainId !== TARGET_CHAIN_ID;

  const [start, setStart] = useState(todayInputValue(7));
  const [end, setEnd] = useState(todayInputValue(10));
  const [hostOverride, setHostOverride] = useState<string>("");
  const [comment, setComment] = useState("");
  const { writeContractAsync, isPending } = useWriteContract();
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const { isLoading: isMining, isSuccess: mined } =
    useWaitForTransactionReceipt({ hash: txHash });

  const nights = useMemo(() => {
    if (!start || !end) return 0;
    const ms =
      new Date(`${end}T12:00:00Z`).getTime() -
      new Date(`${start}T12:00:00Z`).getTime();
    return Math.max(0, Math.round(ms / (24 * 60 * 60 * 1000)));
  }, [start, end]);

  if (!listing) {
    return (
      <div className="pt-10">
        <h1 className="text-2xl font-semibold text-white">Listing not found</h1>
        <button className="nest-btn-secondary mt-4" onClick={() => router.push("/listings")}>
          Back to listings
        </button>
      </div>
    );
  }

  const totalMon = nights * listing.pricePerNightMon;

  async function submit() {
    setErrMsg(null);
    if (!HAS_CONTRACT) {
      setErrMsg(
        "No contract address configured. Set NEXT_PUBLIC_ESCROW_ADDRESS to enable on-chain bookings."
      );
      return;
    }
    if (!listing) return;
    if (!address) {
      setErrMsg("Connect a wallet first.");
      return;
    }
    if (wrongChain) {
      setErrMsg("Switch to Monad Testnet.");
      return;
    }
    if (nights <= 0) {
      setErrMsg("End date must be after start date.");
      return;
    }
    const hostAddr = (hostOverride || listing.hostAddress) as Address;
    if (!hostAddr || !/^0x[0-9a-fA-F]{40}$/.test(hostAddr)) {
      setErrMsg("Host address looks invalid.");
      return;
    }
    if (hostAddr.toLowerCase() === address.toLowerCase()) {
      setErrMsg("Host and traveler must be different addresses.");
      return;
    }
    const startUnix = dateInputToUnix(start);
    const endUnix = dateInputToUnix(end);
    if (startUnix < Math.floor(Date.now() / 1000)) {
      setErrMsg("Start date must be in the future.");
      return;
    }
    const amount = parseEther(totalMon.toString());
    const metadataHash = hashJson({
      listingId: listing.id,
      title: listing.title,
      city: listing.city,
      country: listing.country,
      pricePerNightMon: listing.pricePerNightMon,
      nights,
      comment,
      ts: Date.now(),
    });
    try {
      const hash = await writeContractAsync({
        abi: escrowAbi,
        address: ESCROW_ADDRESS,
        functionName: "createBooking",
        args: [hostAddr, BigInt(startUnix), BigInt(endUnix), amount, metadataHash],
      });
      setTxHash(hash);
    } catch (e: any) {
      setErrMsg(e?.shortMessage || e?.message || "Transaction failed");
    }
  }

  return (
    <div className="pt-8 grid md:grid-cols-2 gap-6">
      <div className="nest-card">
        <div className="text-6xl">{listing.imageEmoji}</div>
        <h1 className="text-2xl font-semibold text-white mt-3">{listing.title}</h1>
        <div className="text-sm text-zinc-400">
          {listing.city}, {listing.country}
        </div>
        <p className="text-zinc-300 mt-3">{listing.description}</p>
        <div className="mt-4 flex flex-wrap gap-1">
          {listing.amenities.map((a) => (
            <span key={a} className="nest-pill">
              {a}
            </span>
          ))}
        </div>
        <div className="mt-5 text-sm">
          <div className="text-zinc-400">Host</div>
          <div className="text-white">
            {listing.hostHandle} · <code className="text-xs">{listing.hostAddress}</code>
          </div>
          <p className="text-zinc-400 mt-1 text-sm">{listing.hostBio}</p>
        </div>
      </div>

      <div className="nest-card">
        <h2 className="font-medium text-white">Request stay</h2>
        <p className="text-xs text-zinc-500 mt-1">
          Creates a booking request on-chain. The host has to accept before
          you can fund it.
        </p>
        <NetworkGuard />

        <div className="grid grid-cols-2 gap-3 mt-4">
          <label className="text-sm">
            <div className="text-zinc-400 mb-1">Check-in</div>
            <input
              type="date"
              className="nest-input"
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </label>
          <label className="text-sm">
            <div className="text-zinc-400 mb-1">Check-out</div>
            <input
              type="date"
              className="nest-input"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </label>
        </div>

        <label className="block text-sm mt-3">
          <div className="text-zinc-400 mb-1">
            Host address override <span className="text-zinc-600">(optional)</span>
          </div>
          <input
            type="text"
            className="nest-input"
            placeholder={listing.hostAddress}
            value={hostOverride}
            onChange={(e) => setHostOverride(e.target.value)}
          />
          <div className="text-xs text-zinc-500 mt-1">
            Mock listings use placeholder addresses. To test the host flow with
            your own wallet, paste a host address you control here.
          </div>
        </label>

        <label className="block text-sm mt-3">
          <div className="text-zinc-400 mb-1">Note for the host (off-chain)</div>
          <textarea
            className="nest-input min-h-[80px]"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Coming with my dog Toba — quiet, vaccinated, loves naps."
          />
        </label>

        <div className="mt-4 text-sm text-zinc-300">
          {nights} nights × {listing.pricePerNightMon} MON ={" "}
          <span className="text-white font-medium">{totalMon} MON</span>
        </div>

        <button
          className="nest-btn-primary mt-4 w-full"
          disabled={isPending || isMining || !address || wrongChain}
          onClick={submit}
        >
          {!address
            ? "Connect wallet"
            : wrongChain
            ? "Wrong network"
            : isPending
            ? "Confirm in wallet…"
            : isMining
            ? "Mining…"
            : "Send booking request"}
        </button>

        {!HAS_CONTRACT && (
          <div className="mt-3 text-xs text-nest-warn">
            Demo mode: no contract address set. Deploy and set
            NEXT_PUBLIC_ESCROW_ADDRESS to send real on-chain requests.
          </div>
        )}
        {errMsg && <div className="text-sm text-nest-danger mt-3">{errMsg}</div>}
        {txHash && (
          <div className="mt-3 text-xs text-zinc-400 flex items-center gap-2">
            {mined ? "Confirmed." : "Pending confirmation…"}
            <TxLink hash={txHash} />
          </div>
        )}
        {mined && (
          <button
            className="nest-btn-secondary mt-3 w-full"
            onClick={() => router.push("/traveler")}
          >
            Go to my trips →
          </button>
        )}
      </div>
    </div>
  );
}
