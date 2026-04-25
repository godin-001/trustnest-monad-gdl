import type { Address } from "viem";

export const ESCROW_ADDRESS = (process.env.NEXT_PUBLIC_ESCROW_ADDRESS || "") as
  | Address
  | "";

export const HAS_CONTRACT = !!ESCROW_ADDRESS;

/**
 * Booking status enum — must mirror EscrowStay.sol.
 */
export const STATUS = [
  "None",
  "Requested",
  "Accepted",
  "Rejected",
  "Funded",
  "Released",
  "Refunded",
] as const;

export type StatusName = (typeof STATUS)[number];

export function statusName(n: number | bigint | undefined): StatusName {
  const v = Number(n ?? 0);
  return (STATUS[v] ?? "None") as StatusName;
}

export type Booking = {
  id: bigint;
  traveler: Address;
  host: Address;
  startDate: bigint;
  endDate: bigint;
  reviewDeadline: bigint;
  amount: bigint;
  metadataHash: `0x${string}`;
  travelerReviewHash: `0x${string}`;
  hostReviewHash: `0x${string}`;
  status: number;
};

/** Minimal ABI of EscrowStay used by the dapp. */
export const escrowAbi = [
  {
    type: "function",
    name: "nextBookingId",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "reviewWindow",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "platformFeeBps",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint16" }],
  },
  {
    type: "function",
    name: "getBooking",
    stateMutability: "view",
    inputs: [{ name: "id", type: "uint256" }],
    outputs: [
      {
        type: "tuple",
        components: [
          { name: "traveler", type: "address" },
          { name: "host", type: "address" },
          { name: "startDate", type: "uint64" },
          { name: "endDate", type: "uint64" },
          { name: "reviewDeadline", type: "uint64" },
          { name: "amount", type: "uint256" },
          { name: "metadataHash", type: "bytes32" },
          { name: "travelerReviewHash", type: "bytes32" },
          { name: "hostReviewHash", type: "bytes32" },
          { name: "status", type: "uint8" },
        ],
      },
    ],
  },
  {
    type: "function",
    name: "createBooking",
    stateMutability: "nonpayable",
    inputs: [
      { name: "host", type: "address" },
      { name: "startDate", type: "uint64" },
      { name: "endDate", type: "uint64" },
      { name: "amount", type: "uint256" },
      { name: "metadataHash", type: "bytes32" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "acceptBooking",
    stateMutability: "nonpayable",
    inputs: [{ name: "id", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "rejectBooking",
    stateMutability: "nonpayable",
    inputs: [{ name: "id", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "fundBooking",
    stateMutability: "payable",
    inputs: [{ name: "id", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "submitReview",
    stateMutability: "nonpayable",
    inputs: [
      { name: "id", type: "uint256" },
      { name: "reviewHash", type: "bytes32" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "releaseFunds",
    stateMutability: "nonpayable",
    inputs: [{ name: "id", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "refund",
    stateMutability: "nonpayable",
    inputs: [{ name: "id", type: "uint256" }],
    outputs: [],
  },
  {
    type: "event",
    name: "BookingRequested",
    inputs: [
      { name: "id", type: "uint256", indexed: true },
      { name: "traveler", type: "address", indexed: true },
      { name: "host", type: "address", indexed: true },
      { name: "startDate", type: "uint64", indexed: false },
      { name: "endDate", type: "uint64", indexed: false },
      { name: "amount", type: "uint256", indexed: false },
      { name: "metadataHash", type: "bytes32", indexed: false },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "BookingAccepted",
    inputs: [{ name: "id", type: "uint256", indexed: true }],
    anonymous: false,
  },
  {
    type: "event",
    name: "BookingRejected",
    inputs: [{ name: "id", type: "uint256", indexed: true }],
    anonymous: false,
  },
  {
    type: "event",
    name: "BookingFunded",
    inputs: [
      { name: "id", type: "uint256", indexed: true },
      { name: "amount", type: "uint256", indexed: false },
      { name: "reviewDeadline", type: "uint64", indexed: false },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "ReviewSubmitted",
    inputs: [
      { name: "id", type: "uint256", indexed: true },
      { name: "reviewer", type: "address", indexed: true },
      { name: "reviewHash", type: "bytes32", indexed: false },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "FundsReleased",
    inputs: [
      { name: "id", type: "uint256", indexed: true },
      { name: "host", type: "address", indexed: true },
      { name: "payout", type: "uint256", indexed: false },
      { name: "fee", type: "uint256", indexed: false },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "BookingRefunded",
    inputs: [
      { name: "id", type: "uint256", indexed: true },
      { name: "traveler", type: "address", indexed: true },
      { name: "amount", type: "uint256", indexed: false },
    ],
    anonymous: false,
  },
] as const;
