import * as React from "react";
import { Link } from "react-router-dom";
import type { DashboardSeriesPoint } from "@/types/database";
import {
  computeCycleWindow,
  formatCompactIDR,
  formatDateShort,
  todayISO,
} from "@/lib/format";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;
const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

interface CycleDayCell {
  iso: string;
  dayOfMonth: number;
  monthShort: string;
  dayIndex: number;
  isFirstOfMonth: boolean;
  isCycleStart: boolean;
  isCycleEnd: boolean;
  isToday: boolean;
  isFuture: boolean;
}

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatDateLongMonth(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "long" });
}

function buildCycleCells(
  periodStart?: string,
  periodEnd?: string,
  cycleStartDay: number = 1,
  today: string = todayISO(),
): {
  leadingBlanks: number;
  cells: CycleDayCell[];
  spansTwoMonths: boolean;
} {
  let startISO = periodStart;
  let endISO = periodEnd;

  if (!startISO || !endISO) {
    const win = computeCycleWindow(cycleStartDay);
    startISO = win.start;
    endISO = win.end;
  }

  const start = new Date(`${startISO}T00:00:00`);
  const end = new Date(`${endISO}T00:00:00`);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end < start
  ) {
    return { leadingBlanks: 0, cells: [], spansTwoMonths: false };
  }

  // Monday = 0, ..., Sunday = 6
  const leadingBlanks = (start.getDay() + 6) % 7;
  const spansTwoMonths =
    start.getMonth() !== end.getMonth() ||
    start.getFullYear() !== end.getFullYear();

  const cells: CycleDayCell[] = [];
  const cursor = new Date(start.getTime());
  let idx = 1;

  while (cursor <= end && idx <= 35) {
    const iso = toISODate(cursor);
    const dayOfMonth = cursor.getDate();
    cells.push({
      iso,
      dayOfMonth,
      monthShort: SHORT_MONTHS[cursor.getMonth()],
      dayIndex: idx,
      isFirstOfMonth: dayOfMonth === 1,
      isCycleStart: idx === 1,
      isCycleEnd: iso === endISO,
      isToday: iso === today,
      isFuture: iso > today,
    });
    cursor.setDate(cursor.getDate() + 1);
    idx += 1;
  }

  return { leadingBlanks, cells, spansTwoMonths };
}

export function CycleCalendar({
  cycleStartDay = 1,
  periodStart,
  periodEnd,
  series = [],
}: {
  cycleStartDay?: number;
  periodStart?: string;
  periodEnd?: string;
  series?: DashboardSeriesPoint[];
}) {
  const today = todayISO();

  const { leadingBlanks, cells, spansTwoMonths } = React.useMemo(
    () => buildCycleCells(periodStart, periodEnd, cycleStartDay, today),
    [periodStart, periodEnd, cycleStartDay, today],
  );

  const seriesByDate = React.useMemo(() => {
    const map = new Map<string, DashboardSeriesPoint>();
    for (const pt of series) {
      map.set(pt.date, pt);
    }
    return map;
  }, [series]);

  const defaultSelectedISO = React.useMemo(() => {
    const todayCell = cells.find((c) => c.isToday);
    return todayCell?.iso ?? cells[0]?.iso ?? "";
  }, [cells]);

  const [selectedISO, setSelectedISO] =
    React.useState<string>(defaultSelectedISO);

  React.useEffect(() => {
    setSelectedISO((prev) =>
      cells.some((c) => c.iso === prev) ? prev : defaultSelectedISO,
    );
  }, [cells, defaultSelectedISO]);

  if (cells.length === 0) return null;

  const selectedCell = cells.find((c) => c.iso === selectedISO) ?? cells[0];
  const selectedPoint = seriesByDate.get(selectedCell.iso);

  const selectedRoleTag = selectedCell.isToday
    ? "Hari ini"
    : selectedCell.isCycleStart
      ? "Awal siklus"
      : selectedCell.isCycleEnd
        ? "Akhir siklus"
        : `Hari ke-${selectedCell.dayIndex}`;

  return (
    <div className="mt-4">
      {/* Weekday Header */}
      <div
        className="mb-1.5 grid grid-cols-7 text-center"
        aria-hidden="true"
      >
        {WEEKDAYS.map((day) => (
          <span
            key={day}
            className="text-[11px] font-medium text-white/55"
          >
            {day}
          </span>
        ))}
      </div>

      {/* Dynamic Cycle Grid */}
      <div
        role="group"
        aria-label="Kalender siklus periode"
        className="grid grid-cols-7 gap-1"
      >
        {Array.from({ length: leadingBlanks }).map((_, i) => (
          <div key={`blank-${i}`} aria-hidden="true" className="h-11" />
        ))}

        {cells.map((cell) => {
          const point = seriesByDate.get(cell.iso);
          const hasIncome = (point?.income ?? 0) > 0;
          const hasExpense = (point?.expense ?? 0) > 0;
          const isSelected = cell.iso === selectedCell.iso;
          const showMonthTag =
            spansTwoMonths && (cell.isCycleStart || cell.isFirstOfMonth);

          const ariaParts = [
            formatDateShort(cell.iso),
            cell.isToday ? "Hari ini" : null,
            cell.isCycleStart ? "Awal siklus" : null,
            cell.isCycleEnd ? "Akhir siklus" : null,
            hasIncome ? `Masuk ${formatCompactIDR(point!.income)}` : null,
            hasExpense ? `Keluar ${formatCompactIDR(point!.expense)}` : null,
          ]
            .filter(Boolean)
            .join(", ");

          return (
            <button
              key={cell.iso}
              type="button"
              aria-label={ariaParts}
              aria-pressed={isSelected}
              onClick={() => setSelectedISO(cell.iso)}
              className={cn(
                "relative flex h-11 w-full flex-col items-center justify-center rounded-xl border text-[13px] tabular-nums transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                isSelected && cell.isToday
                  ? "border-primary/65 bg-primary/20 text-primary font-bold"
                  : isSelected
                    ? "border-white/30 bg-white/[0.12] text-white font-bold"
                    : cell.isToday
                      ? "border-primary/45 bg-primary/[0.08] text-primary font-bold hover:bg-primary/15"
                      : cell.isFuture
                        ? "border-white/[0.05] bg-white/[0.02] text-white/45 hover:border-white/15 hover:text-white/75"
                        : "border-white/[0.08] bg-white/[0.04] text-white/90 hover:border-white/20 hover:bg-white/[0.08]",
              )}
            >
              {showMonthTag && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1 text-[8px] font-semibold uppercase leading-none tracking-wide text-white/55"
                >
                  {cell.monthShort}
                </span>
              )}

              <span className="leading-none">{cell.dayOfMonth}</span>

              {/* Fixed-height dot slot so every date number stays on the exact same baseline */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1.5 flex h-1 items-center gap-0.5"
              >
                {hasIncome && (
                  <span className="h-1 w-1 rounded-full bg-primary" />
                )}
                {hasExpense && (
                  <span className="h-1 w-1 rounded-full bg-rose-400" />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Clean Selected Day Strip (no nested card border) */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-3 text-xs">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="font-semibold text-white">
            {formatDateLongMonth(selectedCell.iso)}
          </span>
          <span aria-hidden="true" className="text-white/35">
            ·
          </span>
          <span className="truncate text-white/65">{selectedRoleTag}</span>
        </div>

        <div className="flex shrink-0 items-center gap-2.5 tabular-nums">
          {selectedCell.isFuture ? (
            <span className="text-white/60">Belum berjalan</span>
          ) : selectedPoint ? (
            selectedPoint.income > 0 || selectedPoint.expense > 0 ? (
              <>
                {selectedPoint.income > 0 && (
                  <span className="font-semibold text-primary">
                    +{formatCompactIDR(selectedPoint.income)}
                  </span>
                )}
                {selectedPoint.expense > 0 && (
                  <span className="font-semibold text-rose-300">
                    -{formatCompactIDR(selectedPoint.expense)}
                  </span>
                )}
              </>
            ) : (
              <span className="text-white/60">Tanpa transaksi</span>
            )
          ) : (
            <Link
              to="/transactions"
              className="font-semibold text-primary hover:underline"
            >
              Cek di Transaksi
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
