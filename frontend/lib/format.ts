import { formatEther } from "viem";

export function shortAddr(addr?: string | null) {
  if (!addr) return "—";
  if (addr.length < 12) return addr;
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export function formatMon(wei: bigint | undefined) {
  if (wei === undefined) return "0 MON";
  return `${formatEther(wei)} MON`;
}

export function formatDate(unix: bigint | number | undefined) {
  if (!unix) return "—";
  const ms = Number(unix) * 1000;
  return new Date(ms).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(unix: bigint | number | undefined) {
  if (!unix) return "—";
  return new Date(Number(unix) * 1000).toLocaleString();
}

export function nowSeconds() {
  return Math.floor(Date.now() / 1000);
}

export function dateInputToUnix(s: string): number {
  // s is YYYY-MM-DD; treat as UTC noon to avoid timezone edge cases on dayjs
  if (!s) return 0;
  return Math.floor(new Date(`${s}T12:00:00Z`).getTime() / 1000);
}

export function todayInputValue(offsetDays = 0): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}
