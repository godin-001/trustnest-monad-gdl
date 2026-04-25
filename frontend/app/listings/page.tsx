import { ListingCard } from "../../components/ListingCard";
import { MOCK_LISTINGS } from "../../lib/mockListings";

export default function ListingsPage() {
  return (
    <div className="pt-8">
      <h1 className="text-2xl font-semibold text-white">Listings</h1>
      <p className="text-sm text-zinc-400 mt-1">
        Mock data for the MVP. Listings live off-chain; only booking state and
        review hashes are on-chain.
      </p>
      <div className="mt-6 grid sm:grid-cols-2 gap-4">
        {MOCK_LISTINGS.map((l) => (
          <ListingCard key={l.id} listing={l} />
        ))}
      </div>
    </div>
  );
}
