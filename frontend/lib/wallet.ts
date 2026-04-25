"use client";

import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import type { Chain } from "viem";

const RPC_URL =
  process.env.NEXT_PUBLIC_MONAD_RPC_URL || "https://testnet-rpc.monad.xyz";

const PROJECT_ID =
  process.env.NEXT_PUBLIC_WC_PROJECT_ID || "109ba504f2a4220af91e6936fe0e41ac";

/**
 * Monad Testnet — values verified from official Monad docs.
 *  chainId    : 10143
 *  rpc        : https://testnet-rpc.monad.xyz
 *  explorer   : https://testnet.monadvision.com
 *  symbol     : MON (18 decimals)
 */
export const monadTestnet: Chain = {
  id: 10143,
  name: "Monad Testnet",
  nativeCurrency: { name: "Monad", symbol: "MON", decimals: 18 },
  rpcUrls: {
    default: { http: [RPC_URL] },
    public: { http: [RPC_URL] },
  },
  blockExplorers: {
    default: { name: "MonadVision", url: "https://testnet.monadvision.com" },
  },
  testnet: true,
};

export const wagmiConfig = getDefaultConfig({
  appName: "TrustNest",
  projectId: PROJECT_ID,
  chains: [monadTestnet],
  ssr: true,
});

export const TARGET_CHAIN_ID = monadTestnet.id;

export const explorerTxUrl = (hash: string) =>
  `${monadTestnet.blockExplorers!.default.url}/tx/${hash}`;

export const explorerAddressUrl = (addr: string) =>
  `${monadTestnet.blockExplorers!.default.url}/address/${addr}`;
