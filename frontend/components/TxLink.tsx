import { explorerTxUrl } from "../lib/wallet";

export function TxLink({
  hash,
  label = "View on explorer",
}: {
  hash?: string | null;
  label?: string;
}) {
  if (!hash) return null;
  return (
    <a
      href={explorerTxUrl(hash)}
      target="_blank"
      rel="noopener noreferrer"
      className="text-xs text-nest-accent underline underline-offset-2 hover:text-white"
    >
      {label} ↗
    </a>
  );
}
