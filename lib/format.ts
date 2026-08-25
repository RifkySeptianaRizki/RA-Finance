/**
 * Formatting helpers — currency, numbers and dates.
 * The app is Indonesia-first, so money is Rupiah (IDR) with no decimals and
 * dates use Indonesian locale labels.
 */

const IDR = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const IDR_NO_SYMBOL = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

/** Format a number as Rupiah, e.g. 29570 -> "Rp29.570". */
export function formatIDR(amount: number): string {
  return IDR.format(Math.round(amount || 0));
}

/** Format a number with thousands separators but no currency symbol. */
export function formatNumber(amount: number): string {
  return IDR_NO_SYMBOL.format(Math.round(amount || 0));
}

/**
 * Compact Rupiah for tight spaces / chart axes.
 * 1_500_000 -> "Rp1,5jt", 29_570 -> "Rp30rb".
 */
export function formatCompactIDR(amount: number): string {
  const value = Math.round(amount || 0);
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000_000)
    return `${sign}Rp${trimZero(abs / 1_000_000_000)}M`;
  if (abs >= 1_000_000) return `${sign}Rp${trimZero(abs / 1_000_000)}jt`;
  if (abs >= 1_000) return `${sign}Rp${trimZero(abs / 1_000)}rb`;
  return `${sign}Rp${abs}`;
}

function trimZero(n: number): string {
  return n
    .toFixed(1)
    .replace(/\.0$/, "")
    .replace(".", ",");
}

/**
 * Parse a user-typed currency string into a number.
 * "Rp1.500.000" or "1.500.000" -> 1500000.
 */
export function parseCurrencyInput(input: string): number {
  const digits = (input || "").replace(/[^0-9]/g, "");
  return digits ? parseInt(digits, 10) : 0;
}

/** Format ISO date (YYYY-MM-DD) as "25 Agu 2026". */
export function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Short label without year, e.g. "25 Agu". */
export function formatDateShort(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

/** Human month label, e.g. "Agustus 2026". */
export function formatMonthLabel(date: Date = new Date()): string {
  return date.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
}

/** Today's date in ISO (local time), e.g. "2026-08-25". */
export function todayISO(): string {
  const d = new Date();
  const tzOffset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tzOffset).toISOString().slice(0, 10);
}

/** First day of the current month as ISO. */
export function startOfMonthISO(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;
}

/** First day of next month as ISO (exclusive upper bound for queries). */
export function startOfNextMonthISO(date: Date = new Date()): string {
  const next = new Date(date.getFullYear(), date.getMonth() + 1, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-01`;
}

/** Relative-ish day label used in transaction lists. */
export function formatDayLabel(iso: string): string {
  const today = todayISO();
  if (iso === today) return "Hari ini";
  const d = new Date(`${iso}T00:00:00`);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yISO = todayISOFrom(yesterday);
  if (iso === yISO) return "Kemarin";
  return formatDate(iso);
}

function todayISOFrom(d: Date): string {
  const tzOffset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tzOffset).toISOString().slice(0, 10);
}
