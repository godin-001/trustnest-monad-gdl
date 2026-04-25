# TrustNest — booking flow

State machine of `EscrowStay.sol`, with the events emitted on each transition
and who is allowed to call which function.

```
                    ┌─────────────────────────────┐
                    │        (no booking yet)     │
                    └─────────────┬───────────────┘
                                  │ traveler.createBooking(host, dates, amount, hash)
                                  ▼
                          ┌───────────────┐
                          │  Requested    │  ◄── BookingRequested
                          └───────┬───────┘
                  host.acceptBooking│         │host.rejectBooking
                                  │         │
                                  ▼         ▼
                          ┌───────────────┐  ┌───────────────┐
                          │   Accepted    │  │   Rejected    │  (terminal)
                          └───────┬───────┘  └───────────────┘
                                  │ traveler.fundBooking{value: amount}
                                  ▼
                          ┌───────────────┐
                          │    Funded     │  ◄── BookingFunded
                          │ (escrow holds │      reviewDeadline = endDate + reviewWindow
                          │   the MON)    │
                          └───────┬───────┘
                                  │
              ┌───────────────────┼─────────────────────────────┐
              │                   │                             │
              │ block.timestamp ≥ endDate                       │
              │                   │                             │
              │   traveler.submitReview(hashT)                  │
              │   host.submitReview(hashH)                      │
              │   (each side once, both required for release)   │
              │                   │                             │
              ▼                   ▼                             ▼
    ┌─────────────────┐  ┌─────────────────┐         block.timestamp > reviewDeadline
    │ One side only   │  │ Both reviews on │         AND not both reviews:
    │   reviewed      │  │     chain       │              anyone.refund(id)
    └─────────┬───────┘  └────────┬────────┘                  │
              │                   │                            ▼
              │                   │ anyone.releaseFunds(id)   ┌────────────┐
              │                   ▼                            │  Refunded  │
              │            ┌─────────────┐                     │ (traveler  │
              │            │  Released   │ ◄── FundsReleased   │  paid back)│
              │            │ (host paid) │                     └────────────┘
              │            └─────────────┘                          ▲
              │                   ▲                                 │
              └───────────────────┴─────────────────────────────────┘
                  if window expires before both reviews → Refund path is taken.
                  if both reviews land before window expires → Release path stays open
                  even after window (refund is blocked once both reviewed).
```

## Events

| Event             | When                                           |
| ----------------- | ---------------------------------------------- |
| BookingRequested  | Traveler creates a request.                    |
| BookingAccepted   | Host accepts (Requested → Accepted).           |
| BookingRejected   | Host rejects (Requested → Rejected, terminal). |
| BookingFunded     | Traveler funds (Accepted → Funded).            |
| ReviewSubmitted   | Either side submits their review hash.         |
| FundsReleased     | Host paid out (Funded → Released, terminal).   |
| BookingRefunded   | Traveler refunded (Funded → Refunded, terminal).|

## Authorization matrix

| Function          | Caller                                  | Required state           |
| ----------------- | --------------------------------------- | ------------------------ |
| `createBooking`   | anyone (the caller becomes traveler)    | —                        |
| `acceptBooking`   | host of the booking                     | Requested                |
| `rejectBooking`   | host of the booking                     | Requested                |
| `fundBooking`     | traveler of the booking, exact `value`  | Accepted                 |
| `submitReview`    | traveler **or** host (each once)        | Funded, after `endDate`  |
| `releaseFunds`    | **anyone** (trustless trigger)          | Funded **and** both reviews present |
| `refund`          | **anyone** (trustless trigger)          | Funded **and** `now > reviewDeadline` **and** not both reviewed |
