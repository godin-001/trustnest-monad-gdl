import type { Address } from "viem";

export type Listing = {
  id: string;
  title: string;
  city: string;
  country: string;
  pricePerNightMon: number;
  petsAllowed: boolean;
  description: string;
  amenities: string[];
  hostAddress: Address;
  hostHandle: string;
  hostBio: string;
  imageEmoji: string;
};

/**
 * Seed listings for the demo. The hostAddress values are placeholders — replace
 * one with a wallet you actually control to test the host flow end-to-end.
 *
 * In the host panel UI we list bookings by the *connected* address, so any host
 * address that connects via WalletConnect will see their incoming requests.
 */
export const MOCK_LISTINGS: Listing[] = [
  {
    id: "lakeside-cabin",
    title: "Lakeside cabin with two huskies",
    city: "Bariloche",
    country: "Argentina",
    pricePerNightMon: 0.05,
    petsAllowed: true,
    description:
      "Cozy wood cabin by the lake. Bring your dog — Toba and Nuna will share the couch. Wood stove, fast Wi-Fi, mountain trails at the door.",
    amenities: ["Wi-Fi", "Wood stove", "Pet-friendly", "Hiking trails"],
    hostAddress: "0x1111111111111111111111111111111111111111",
    hostHandle: "@valentina",
    hostBio: "Mountain guide and dog person. Hosting since 2024.",
    imageEmoji: "🏞️",
  },
  {
    id: "barrio-sur-loft",
    title: "Loft in Barrio Sur, parrots welcome",
    city: "Montevideo",
    country: "Uruguay",
    pricePerNightMon: 0.04,
    petsAllowed: true,
    description:
      "Top-floor loft with rambla view. Parrot-safe windows, large terrace and a friendly cockatiel named Pluma to keep yours company.",
    amenities: ["Wi-Fi", "Terrace", "Bird-friendly", "Walking distance to beach"],
    hostAddress: "0x2222222222222222222222222222222222222222",
    hostHandle: "@diego",
    hostBio: "Architect, vinyl collector, dad to three parrots.",
    imageEmoji: "🦜",
  },
  {
    id: "centro-studio-cdmx",
    title: "Centro studio with rooftop, cat-friendly",
    city: "Ciudad de México",
    country: "México",
    pricePerNightMon: 0.06,
    petsAllowed: true,
    description:
      "Bright studio one block from Bellas Artes. Two resident cats and a quiet rooftop with sunsets. Long stays welcome.",
    amenities: ["Wi-Fi", "Rooftop", "Cat-friendly", "Workspace"],
    hostAddress: "0x3333333333333333333333333333333333333333",
    hostHandle: "@mariana",
    hostBio: "Editor, runs a community fund for street cats.",
    imageEmoji: "🐈",
  },
];

export function findListing(id: string): Listing | undefined {
  return MOCK_LISTINGS.find((l) => l.id === id);
}
