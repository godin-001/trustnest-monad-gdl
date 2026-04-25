# MVP limitations & future work

A focused MVP for the MonadGDL hackathon. The list below is the deliberate
"not in scope yet" surface — knowing exactly what was cut is part of the
deliverable.

## Limitations

1. **Off-chain content.** Listings live in `frontend/lib/mockListings.ts`.
   Reviews are not persisted at all in the MVP — only their `keccak256` digest
   is anchored on-chain via `submitReview(reviewHash)`. The contract treats
   that hash as a commitment, not a verifier.
2. **Mock host addresses.** Seed listings use placeholder host addresses
   (`0x111…`, `0x222…`, `0x333…`). The booking form exposes a "host address
   override" so the demo flow works end-to-end with two wallets you control.
3. **No host registry.** Anyone can be a host by being passed as the `host`
   argument to `createBooking`. There&rsquo;s no on-chain whitelisting,
   verification, or staking.
4. **No dispute resolution.** Both sides must review or someone calls refund.
   No third party arbitrates. This keeps the trust model simple but means a
   sufficiently motivated host could always force a refund by withholding their
   review (and lose the income); a sufficiently motivated traveler could
   withhold theirs to force a refund (and lose the stay). Symmetric.
5. **Single global `reviewWindow`.** Set at deploy time (7 days in the script).
   Per-booking windows aren&rsquo;t supported in the MVP.
6. **Booking enumeration.** The frontend reads bookings by iterating
   `nextBookingId`. Production would index `BookingRequested` events via a
   subgraph, ponder, or a small backend.
7. **Platform fee disabled.** `platformFeeBps = 0` in the deploy script. The
   fee math, fee event field, and the fee-recipient check are in place; flipping
   it on means redeploying with non-zero bps and a `feeRecipient`.
8. **No traveler-side cancellation.** A traveler can&rsquo;t cancel a `Requested`
   booking; they&rsquo;d need the host to reject it. Easy to add (`cancelBooking`
   for `status == Requested`) but skipped for clarity.
9. **No partial refunds / cancellation policy.** Stay funding is fully escrowed
   until release-or-refund. There&rsquo;s no "host can keep 30% if traveler
   cancels late" logic.
10. **Native MON only.** No ERC-20 path. Adding USDC-on-Monad later is a
    contract redeploy with a token argument — no other interface change.
11. **No reputation surfacing.** The on-chain review hashes aren&rsquo;t aggregated
    into a per-address reputation score in the UI yet.

## Future work

1. **Pin off-chain JSON to IPFS.** Replace the local JSON with `ipfs://CID`,
   keep `metadataHash` and `reviewHash` as commitments to the pinned content,
   and make the UI fetch the content for display.
2. **Reputation NFTs / SBTs.** Mint a non-transferable badge to traveler and
   host on every `FundsReleased`, encoding (counterparty, role, rating). Use
   that to render reputation aggregates on profiles.
3. **Optional staking-based host listing.** Host stakes a small amount of MON
   to be listed; slashed on serial fraud reports. Gives the platform soft
   moderation without custody.
4. **Fee split.** Implement the original brief&rsquo;s 70 / 20 / 10 split
   (host / platform / community fund) inside `releaseFunds`. Requires
   governance for the platform & community recipients.
5. **Per-booking review window** and **cancellation policy** parameters on
   `createBooking` for richer host control.
6. **Subgraph + indexer** so the host and traveler dashboards don&rsquo;t need
   to scan the contract on every load.
7. **Emergency upgrade plan that respects the no-custody promise.** E.g.
   funds-in-flight stay in the original contract; new bookings flow to a new
   contract. The MVP&rsquo;s `EscrowStay` is intentionally non-upgradeable so
   the trust story stays simple.
8. **Email / push notifications via the wallet** (XMTP or similar) so a host
   sees a request without polling the dashboard.
9. **Dispute hook.** Optional `disputeWindow` that pauses release/refund and
   requires an oracle/jury verdict before settling. Off by default.
10. **i18n.** UI strings are English-only in the MVP.
