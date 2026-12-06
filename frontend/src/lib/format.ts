/**
 * Formatting helpers — currency, numbers and dates.
 * Indonesia-first: Rupiah (IDR) with no decimals and Indonesian locale labels.
 */

const IDR = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const IDR_NO_SYMBOL = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

export function formatIDR(amount: number): string {
  return IDR.format(Math.round(amount || 0));
}

export function formatNumber(amount: number): string {
  return IDR_NO_SYMBOL.format(Math.round(amount || 0));
}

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

export function parseCurrencyInput(input: string): number {
  const digits = (input || "").replace(/[^0-9]/g, "");
  return digits ? parseInt(digits, 10) : 0;
}

export function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateShort(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

export function formatMonthLabel(date: Date = new Date()): string {
  return date.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
}

export function todayISO(): string {
  const d = new Date();
  const tzOffset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tzOffset).toISOString().slice(0, 10);
}

export function startOfMonthISO(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;
}

export function startOfNextMonthISO(date: Date = new Date()): string {
  const next = new Date(date.getFullYear(), date.getMonth() + 1, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-01`;
}

export function formatDayLabel(iso: string): string {
  const today = todayISO();
  if (iso === today) return "Hari ini";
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

function clampDay(year: number, monthZeroBased: number, day: number): number {
  const lastDay = new Date(year, monthZeroBased + 1, 0).getDate();
  return Math.max(1, Math.min(day, lastDay));
}

/**
 * Compute [startISO, endISO] (inclusive) for a custom monthly reset day (1..31),
 * matching the Go backend's CycleWindow calculation.
 */
export function computeCycleWindow(
  startDay: number,
  refDate: Date = new Date(),
): { start: string; end: string } {
  const safeDay = Math.max(1, Math.min(31, Math.round(startDay || 1)));
  const y = refDate.getFullYear();
  const m = refDate.getMonth();
  const d = refDate.getDate();
  const anchor = clampDay(y, m, safeDay);

  let startYear = y;
  let startMonth = m;
  if (d < anchor) {
    const prev = new Date(y, m - 1, 1);
    startYear = prev.getFullYear();
    startMonth = prev.getMonth();
  }

  const startDate = new Date(
    startYear,
    startMonth,
    clampDay(startYear, startMonth, safeDay),
  );
  const nextBase = new Date(startYear, startMonth + 1, 1);
  const nextStart = new Date(
    nextBase.getFullYear(),
    nextBase.getMonth(),
    clampDay(nextBase.getFullYear(), nextBase.getMonth(), safeDay),
  );
  const endDate = new Date(
    nextStart.getFullYear(),
    nextStart.getMonth(),
    nextStart.getDate() - 1,
  );

  return {
    start: todayISOFrom(startDate),
    end: todayISOFrom(endDate),
  };
}

/** Compute [start, end] (inclusive, Monday..Sunday) for the current week. */
export function computeWeekWindow(refDate: Date = new Date()): {
  start: string;
  end: string;
} {
  const offsetFromMonday = (refDate.getDay() + 6) % 7;
  const startDate = new Date(
    refDate.getFullYear(),
    refDate.getMonth(),
    refDate.getDate() - offsetFromMonday,
  );
  const endDate = new Date(
    startDate.getFullYear(),
    startDate.getMonth(),
    startDate.getDate() + 6,
  );
  return {
    start: todayISOFrom(startDate),
    end: todayISOFrom(endDate),
  };
}

/** Human week range label, e.g. "30 Nov – 6 Des 2026". */
export function formatWeekRange(startISO: string, endISO: string): string {
  const s = new Date(`${startISO}T00:00:00`);
  const e = new Date(`${endISO}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) {
    return `${startISO} – ${endISO}`;
  }
  if (s.getFullYear() === e.getFullYear()) {
    return `${formatDateShort(startISO)} – ${formatDate(endISO)}`;
  }
  return `${formatDate(startISO)} – ${formatDate(endISO)}`;
}

/** Human period label, e.g. "15 Nov – 14 Des 2026" or "Desember 2026" when day=1. */
export function formatPeriodRange(
  startISO?: string,
  endISO?: string,
  cycleStartDay: number = 1,
): string {
  if (!startISO || !endISO || cycleStartDay === 1) {
    if (startISO) {
      const d = new Date(`${startISO}T00:00:00`);
      if (!Number.isNaN(d.getTime())) return formatMonthLabel(d);
    }
    return formatMonthLabel();
  }
  const s = new Date(`${startISO}T00:00:00`);
  const e = new Date(`${endISO}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) {
    return formatMonthLabel();
  }
  if (s.getFullYear() === e.getFullYear()) {
    return `${formatDateShort(startISO)} – ${formatDate(endISO)}`;
  }
  return `${formatDate(startISO)} – ${formatDate(endISO)}`;
}

/** Compact period label for tight spots like BalanceCard, e.g. "15 Nov – 14 Des". */
export function formatPeriodShort(
  startISO?: string,
  endISO?: string,
  cycleStartDay: number = 1,
): string {
  if (!startISO || !endISO || cycleStartDay === 1) {
    return formatMonthLabel();
  }
  return `${formatDateShort(startISO)} – ${formatDateShort(endISO)}`;
}

/** Elapsed days & days remaining in an inclusive [periodStart, periodEnd] cycle. */
export function computeCycleProgress(
  periodStart?: string,
  periodEnd?: string,
  today: string = todayISO(),
): {
  dayIndex: number;
  totalDays: number;
  daysRemaining: number;
  pct: number;
} {
  if (!periodStart || !periodEnd) {
    return { dayIndex: 1, totalDays: 30, daysRemaining: 29, pct: 3 };
  }
  const start = new Date(`${periodStart}T00:00:00`);
  const end = new Date(`${periodEnd}T00:00:00`);
  const now = new Date(`${today}T00:00:00`);
  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    Number.isNaN(now.getTime())
  ) {
    return { dayIndex: 1, totalDays: 30, daysRemaining: 29, pct: 3 };
  }
  const msDay = 86_400_000;
  const totalDays = Math.max(
    1,
    Math.round((end.getTime() - start.getTime()) / msDay) + 1,
  );
  const rawIndex = Math.round((now.getTime() - start.getTime()) / msDay) + 1;
  const dayIndex = Math.max(1, Math.min(totalDays, rawIndex));
  const daysRemaining = Math.max(0, totalDays - dayIndex);
  const pct = Math.min(
    100,
    Math.max(0, Math.round((dayIndex / totalDays) * 100)),
  );
  return { dayIndex, totalDays, daysRemaining, pct };
}
