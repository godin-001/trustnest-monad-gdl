import { statusName } from "../lib/contract";

const COLORS: Record<string, string> = {
  None: "bg-zinc-700 text-zinc-100",
  Requested: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  Accepted: "bg-blue-500/20 text-blue-300 border-blue-500/40",
  Rejected: "bg-rose-500/20 text-rose-300 border-rose-500/40",
  Funded: "bg-violet-500/20 text-violet-300 border-violet-500/40",
  Released: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  Refunded: "bg-sky-500/20 text-sky-300 border-sky-500/40",
};

export function StatusBadge({ status }: { status: number | bigint | undefined }) {
  const name = statusName(status);
  const cls = COLORS[name] ?? COLORS.None;
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs border ${cls}`}
    >
      {name}
    </span>
  );
}
