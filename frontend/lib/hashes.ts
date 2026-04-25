import { keccak256, toHex } from "viem";

/**
 * Off-chain content is stored locally for the MVP; only its keccak256 digest
 * is anchored on-chain via metadataHash / reviewHash.
 */
export function hashJson(value: unknown): `0x${string}` {
  const json = JSON.stringify(value);
  return keccak256(toHex(json));
}
