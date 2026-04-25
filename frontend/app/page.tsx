import Link from "next/link";
import { HAS_CONTRACT, ESCROW_ADDRESS } from "../lib/contract";

export default function HomePage() {
  return (
    <div className="pt-10">
      <section className="mb-12">
        <p className="text-xs uppercase tracking-widest text-nest-accent mb-3">
          Decentralized stays · Monad Testnet
        </p>
        <h1 className="text-4xl sm:text-5xl font-semibold text-white tracking-tight">
          Stays escrow without custody.
          <br />
          <span className="text-nest-accent2">Both sides review. Both sides keep funds safe.</span>
        </h1>
        <p className="mt-5 text-zinc-400 max-w-2xl">
          TrustNest is a minimal Airbnb-style protocol. Travelers fund a booking
          in MON; funds release to the host only when both parties leave a
          review. No platform custody, no admin override, no trapped funds — if
          the review window expires, anyone can refund the traveler.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className="nest-btn-primary" href="/listings">
            Browse listings
          </Link>
          <Link className="nest-btn-secondary" href="/host">
            I&rsquo;m a host
          </Link>
          <Link className="nest-btn-secondary" href="/traveler">
            My trips
          </Link>
        </div>
      </section>

      <section className="grid sm:grid-cols-3 gap-4 mb-12">
        <Step
          n="1"
          title="Request"
          body="Traveler picks a listing and sends a booking request with dates and price to the host."
        />
        <Step
          n="2"
          title="Accept & fund"
          body="Host accepts on-chain. Only the traveler can fund — MON goes into the escrow contract."
        />
        <Step
          n="3"
          title="Stay & review"
          body="After the stay ends, both sides review. Once both reviews exist, anyone can release funds to the host."
        />
      </section>

      <section className="nest-card mb-12">
        <h2 className="font-medium text-white mb-2">System status</h2>
        <ul className="text-sm text-zinc-400 space-y-1">
          <li>
            Network: <span className="text-white">Monad Testnet (chainId 10143)</span>
          </li>
          <li>
            Contract:{" "}
            {HAS_CONTRACT ? (
              <code className="text-white break-all">{ESCROW_ADDRESS}</code>
            ) : (
              <span className="text-nest-warn">
                not configured — running in mock-data demo mode. Deploy the
                contract and set <code>NEXT_PUBLIC_ESCROW_ADDRESS</code>.
              </span>
            )}
          </li>
          <li>Payment: native MON</li>
          <li>Platform fee: 0% (MVP)</li>
        </ul>
      </section>

      <section className="grid sm:grid-cols-2 gap-4">
        <Bullet
          title="No platform custody"
          body="Funds live in the EscrowStay contract. Nobody — not even a deployer — can move them out of the contract&rsquo;s rules."
        />
        <Bullet
          title="No trapped funds"
          body="If the review window expires without both reviews, anyone can refund the traveler. No admin needed."
        />
        <Bullet
          title="Bilateral reviews"
          body="Each side reviews exactly once. The release condition is symmetric — no side can hold the other hostage."
        />
        <Bullet
          title="Reentrancy-safe"
          body="Fund / release / refund are guarded. Fee logic is in place but disabled (0 bps) for the MVP."
        />
      </section>
    </div>
  );
}

function Step({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <div className="nest-card">
      <div className="text-nest-accent text-sm font-mono">Step {n}</div>
      <div className="font-medium text-white mt-1">{title}</div>
      <div className="text-sm text-zinc-400 mt-1">{body}</div>
    </div>
  );
}

function Bullet({ title, body }: { title: string; body: string }) {
  return (
    <div className="nest-card">
      <div className="font-medium text-white">{title}</div>
      <div className="text-sm text-zinc-400 mt-1">{body}</div>
    </div>
  );
}
