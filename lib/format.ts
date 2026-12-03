const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "No AWS date on file";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  return `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}

export function toNumber(v: number | string | null | undefined): number {
  if (v === null || v === undefined || v === "") return 0;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

export function fmtUsd(v: number | string | null | undefined): string {
  const n = toNumber(v);
  return `$${n.toLocaleString("en-US", { maximumFractionDigits: n < 10 ? 2 : 0 })}`;
}

export function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

/** Countdown or age for a date, given days from the backend (positive = in the future). */
export function relDays(days: number | null | undefined): string {
  if (days === null || days === undefined) return "";
  if (days === 0) return "today";
  if (days > 0) return `in ${days} ${plural(days, "day", "days")}`;
  const a = Math.abs(days);
  return `${a} ${plural(a, "day", "days")} ago`;
}

export const STATE_WORDS = {
  fresh: "Fresh",
  use_soon: "Use soon",
  past_best_before: "Past best before",
  past_use_by: "Past use by",
} as const;

export const STATE_RANK = { past_use_by: 0, past_best_before: 1, use_soon: 2, fresh: 3 } as const;
