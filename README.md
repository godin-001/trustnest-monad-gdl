# TrustNest

A decentralized Airbnb-style escrow on **Monad Testnet**. Travelers fund stays in
native **MON**; funds release to the host only when **both** sides leave a review.
If the review window expires without both reviews, anyone can refund the
traveler. There is no platform custody, no admin override, no path that traps
funds.

Built for the **MonadGDL** hackathon as a focused, demo-ready MVP.

---

## Stack

- **Solidity 0.8.24** + **Hardhat** (toolbox 5, ethers v6) — contracts, tests,
  deploy script.
- **Next.js 14** (App Router) + **TypeScript** + **Tailwind CSS** — frontend.
- **wagmi v2 / viem v2 / @rainbow-me/rainbowkit v2** — wallet UX, including
  WalletConnect via the supplied project id.

### Repo layout

```
contracts/EscrowStay.sol      # main contract
test/EscrowStay.test.ts       # full test suite (24 cases)
scripts/deploy.ts             # deploy script (Monad Testnet by default)
hardhat.config.ts             # Hardhat config with monadTestnet network

frontend/
  app/                        # Next.js App Router pages
  components/                 # UI components
  lib/
    contract.ts               # ABI + booking types + status enum
    wallet.ts                 # Monad chain config + wagmi/RainbowKit config
    mockListings.ts           # 3 seed listings
    useBookings.ts            # paginated read of bookings
    hashes.ts, format.ts      # helpers
  .env.example
```

---

## Monad Testnet config (verified from Monad docs)

| Field      | Value                              |
| ---------- | ---------------------------------- |
| Chain id   | `10143`                            |
| RPC URL    | `https://testnet-rpc.monad.xyz`    |
| Explorer   | `https://testnet.monadvision.com`  |
| Symbol     | `MON` (18 decimals)                |
| Name       | Monad Testnet                      |

---

## Install

> Requires Node 20+ (tested on Node 24). Two `package.json`s — one at the root
> for Hardhat, one in `frontend/` for Next.js.

```bash
# Hardhat workspace (contract + tests + deploy)
npm install

# Frontend
npm run frontend:install
# or:  npm --prefix frontend install
```

## Configure

1. Copy `.env.example` to `.env` at the repo root and fill `PRIVATE_KEY` with a
   funded Monad Testnet deployer key.
2. Copy `frontend/.env.example` to `frontend/.env.local` and fill
   `NEXT_PUBLIC_ESCROW_ADDRESS` after you deploy. The WalletConnect project id
   is already wired (`109ba504f2a4220af91e6936fe0e41ac`).

If you run the frontend without `NEXT_PUBLIC_ESCROW_ADDRESS`, it boots in
**demo mode**: you can still browse listings, connect a wallet, and inspect the
UI, but on-chain writes are disabled and clearly flagged.

## Run locally

```bash
# Tests
npm test                          # runs hardhat test (24 passing)

# Optional: a local Hardhat node and a deploy against it
npm run node                      # in one terminal
npm run deploy:local              # in another
# copy the printed address into frontend/.env.local

# Frontend
npm run frontend:dev              # http://localhost:3000
```

## Deploy to Monad Testnet

```bash
npm run deploy:monad
# Prints the deployed address. Put it in frontend/.env.local:
#   NEXT_PUBLIC_ESCROW_ADDRESS=0x...
```

The script deploys `EscrowStay(reviewWindow = 7 days, platformFeeBps = 0,
feeRecipient = address(0))`. To enable a fee later, redeploy with non-zero bps
and a recipient (the contract intentionally has no admin to mutate it).

## Funding a wallet

Get Monad Testnet MON from the official faucet listed in the Monad developer
docs. The same wallet you funded should be the `PRIVATE_KEY` in `.env`.

---

## Demo: positive path

1. Wallet **A** is the traveler, wallet **B** is the host. Send a tiny amount of
   MON to both.
2. As **A**: open `http://localhost:3000/listings`, click a listing, set
   dates, paste **B**&rsquo;s address into the **Host address override** field
   (mock listings ship with placeholder host addresses), submit.
3. Switch to wallet **B**, open `/host`, click the new request, **Accept**.
4. Switch back to wallet **A**, open the booking page, **Fund booking**. The
   amount of MON moves into the contract.
5. To skip the actual stay, redeploy with a tiny `reviewWindow` for testing —
   or point your dates a few days into the past on a fresh deploy with a small
   start cushion. (For the live testnet demo, plan dates ~1 day out and wait.)
6. After the **endDate** passes, both wallets submit a review (rating + comment).
7. Once both reviews are on-chain, anyone can press **Release funds**. MON
   transfers to the host.

## Demo: refund path

1. Same setup through funding.
2. Either side skips their review (or both do).
3. After `endDate + reviewWindow`, anyone can press **Refund traveler** on the
   booking page. MON returns to wallet **A**.

---

## Booking states

```
None ──► Requested ──► Accepted ──► Funded ──► Released  (host paid)
                  │                      │
                  └─► Rejected           └─► Refunded   (traveler refunded)
```

See [`FLOW.md`](./FLOW.md) for a fuller diagram with events.

## Trust properties

- **No platform custody.** Funds live in the contract; the deployer has no key
  to move them.
- **No admin release.** `releaseFunds` is callable by anyone but only when both
  review hashes are present.
- **No trapped funds.** If the review window closes without both reviews,
  `refund` is callable by anyone and pays back the traveler.
- **One review per side.** The contract rejects a second submission per party.
- **Idempotent terminals.** Once `Released` or `Refunded`, all mutations revert.
- **Reentrancy guard.** Fund / release / refund are protected.

---

## MVP limitations & future work

These are intentional simplifications to ship a focused demo. They&rsquo;re flagged
both here and in [`LIMITATIONS.md`](./LIMITATIONS.md):

- **Off-chain listings & reviews.** Only `metadataHash` and review hashes are
  on-chain. The actual content currently lives in mock data / the user&rsquo;s
  prompt input. Production would pin JSON to IPFS / Arweave and store the CID.
- **Mock host addresses.** Seed listings use placeholder addresses; the UI
  exposes a "host address override" so the demo flow works end-to-end without
  a real host registry.
- **Booking enumeration via iteration.** The frontend reads bookings by
  iterating `nextBookingId`. Production should index `BookingRequested` events
  via a subgraph or similar.
- **Single global `reviewWindow`.** Set at deploy time; not per-booking.
- **Platform fee disabled.** `platformFeeBps = 0` in the deploy script. The
  fee math is in place; flipping it on means redeploying with non-zero bps and
  a `feeRecipient`.
- **No dispute resolution.** Both sides must review or someone calls refund.
  No third-party arbitration in the MVP.
- **No reputation NFT yet.** A natural next step: mint a non-transferable
  reputation badge to each address every time `FundsReleased` fires, encoding
  the (rating, role) signal so it&rsquo;s portable across hosts/travelers.
- **Bookings cannot be cancelled by the traveler before the host responds.**
  Easy to add (`status == Requested`) but skipped for clarity.
- **Future fee split (per the original brief).** A 70 / 20 / 10 split between
  host / platform / community fund is straightforward to add inside
  `releaseFunds` once governance for the platform & community recipients is
  defined.

---

## Scripts cheat-sheet

| Where      | Command                          | What it does                                  |
| ---------- | -------------------------------- | --------------------------------------------- |
| Root       | `npm test`                       | Hardhat test suite (24 passing).              |
| Root       | `npm run compile`                | Compile Solidity.                             |
| Root       | `npm run node`                   | Local Hardhat JSON-RPC node (chainId 31337).  |
| Root       | `npm run deploy:local`           | Deploy to local node.                         |
| Root       | `npm run deploy:monad`           | Deploy to Monad Testnet.                      |
| Root       | `npm run frontend:install`       | `npm install` inside `frontend/`.             |
| Root       | `npm run frontend:dev`           | `next dev` on port 3000.                      |
| Root       | `npm run frontend:build`         | `next build`.                                 |
| `frontend/`| `npm run dev`                    | Same as `frontend:dev`.                       |
| `frontend/`| `npm run build`                  | Same as `frontend:build`.                     |

---

## License

MIT.
