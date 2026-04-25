"use client";

import { useAccount, useSwitchChain } from "wagmi";
import { TARGET_CHAIN_ID, monadTestnet } from "../lib/wallet";

/**
 * Renders a banner with a "switch / add Monad Testnet" button when the wallet
 * is on the wrong network. Returns `null` once the wallet is on Monad Testnet
 * (or not connected at all — the rest of the UI handles the "connect" state).
 */
export function NetworkGuard() {
  const { isConnected, chainId } = useAccount();
  const { switchChain, isPending } = useSwitchChain();

  if (!isConnected) return null;
  if (chainId === TARGET_CHAIN_ID) return null;

  return (
    <div className="mb-4 rounded-xl border border-nest-warn/40 bg-nest-warn/10 p-4 text-sm flex items-center justify-between gap-4">
      <div>
        <div className="font-medium text-nest-warn">Wrong network</div>
        <div className="text-zinc-300">
          You&rsquo;re on chain {chainId ?? "?"}. TrustNest runs on Monad Testnet
          (chainId {TARGET_CHAIN_ID}).
        </div>
      </div>
      <button
        className="nest-btn-primary"
        onClick={() => switchChain({ chainId: monadTestnet.id })}
        disabled={isPending}
      >
        {isPending ? "Switching…" : "Switch / add Monad Testnet"}
      </button>
    </div>
  );
}
