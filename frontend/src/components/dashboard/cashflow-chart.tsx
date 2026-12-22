import * as React from "react";
import { motion } from "framer-motion";
import { formatCompactIDR, formatDateShort } from "@/lib/format";
import { AnimatedCurrency } from "@/components/ui/animated-currency";

type Point = { date: string; income: number; expense: number; net: number };

export function CashflowChart({ series }: { series: Point[] }) {
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(0);
  const [hover, setHover] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (!wrapRef.current) return;
    const el = wrapRef.current;
    const ro = new ResizeObserver((entries) => {
      setWidth(entries[0].contentRect.width);
    });
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const height = 168;
  const pad = { top: 14, right: 6, bottom: 24, left: 6 };
  const innerW = Math.max(0, width - pad.left - pad.right);
  const innerH = height - pad.top - pad.bottom;
  const baseline = height - pad.bottom;

  const { max, hasData, labelIdx } = React.useMemo(() => {
    const m = Math.max(
      1,
      ...series.map((d) => Math.max(d.income, d.expense)),
    );
    const len = series.length;
    return {
      max: m,
      hasData: series.some((d) => d.income > 0 || d.expense > 0),
      labelIdx: len > 1 ? [0, Math.floor((len - 1) / 2), len - 1] : [0],
    };
  }, [series]);

  const n = series.length;
  const slotW = n > 0 ? innerW / n : 0;
  const barW = Math.max(3, Math.min(8, Math.floor(slotW * 0.28)));
  const pairGap = Math.max(1.5, Math.min(3, slotW * 0.08));

  const barHeight = (val: number) => {
    if (val <= 0) return 0;
    const raw = (val / max) * innerH;
    // Keep small daily amounts clearly visible next to large payday spikes
    return Math.max(4, raw);
  };

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    if (n === 0 || innerW === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left - pad.left;
    const idx = Math.min(n - 1, Math.max(0, Math.floor(px / slotW)));
    setHover(idx);
  }

  const active = hover != null ? series[hover] : null;
  const centerX = (i: number) => pad.left + (i + 0.5) * slotW;

  return (
    <div ref={wrapRef} className="relative w-full min-w-0 overflow-hidden">
      {width > 0 && (
        <svg
          width={width}
          height={height}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
          className="block max-w-full touch-none select-none"
        >
          <defs>
            <linearGradient id="incomeBarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d9ff4d" />
              <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0.65" />
            </linearGradient>
            <linearGradient id="expenseBarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fb7185" />
              <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.6" />
            </linearGradient>
          </defs>

          {/* Subtle mid-height dashed guide */}
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={pad.top + innerH * 0.5}
            y2={pad.top + innerH * 0.5}
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={1}
            strokeDasharray="3 4"
          />

          {/* Baseline */}
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={baseline}
            y2={baseline}
            stroke="rgba(255,255,255,0.12)"
            strokeWidth={1}
          />

          {/* Hovered column highlight */}
          {hover != null && slotW > 0 && (
            <rect
              x={pad.left + hover * slotW + 2}
              y={pad.top}
              width={Math.max(0, slotW - 4)}
              height={innerH}
              rx={6}
              fill="rgba(255,255,255,0.05)"
            />
          )}

          {/* Dual rounded pill bars per day */}
          {hasData &&
            series.map((pt, i) => {
              const cx = centerX(i);
              const incH = barHeight(pt.income);
              const expH = barHeight(pt.expense);
              const isDimmed = hover != null && hover !== i;
              const incX = cx - pairGap / 2 - barW;
              const expX = cx + pairGap / 2;

              return (
                <g
                  key={pt.date}
                  style={{ opacity: isDimmed ? 0.4 : 1, transition: "opacity 150ms ease" }}
                >
                  {incH > 0 ? (
                    <motion.rect
                      x={incX}
                      width={barW}
                      rx={Math.min(3, barW / 2)}
                      fill="url(#incomeBarGrad)"
                      initial={{ y: baseline, height: 0 }}
                      animate={{ y: baseline - incH, height: incH }}
                      transition={{ duration: 0.45, delay: i * 0.018, ease: "easeOut" }}
                    />
                  ) : (
                    <rect
                      x={incX}
                      y={baseline - 2}
                      width={barW}
                      height={2}
                      rx={1}
                      fill="rgba(255,255,255,0.08)"
                    />
                  )}

                  {expH > 0 ? (
                    <motion.rect
                      x={expX}
                      width={barW}
                      rx={Math.min(3, barW / 2)}
                      fill="url(#expenseBarGrad)"
                      initial={{ y: baseline, height: 0 }}
                      animate={{ y: baseline - expH, height: expH }}
                      transition={{ duration: 0.45, delay: i * 0.018 + 0.04, ease: "easeOut" }}
                    />
                  ) : (
                    <rect
                      x={expX}
                      y={baseline - 2}
                      width={barW}
                      height={2}
                      rx={1}
                      fill="rgba(255,255,255,0.08)"
                    />
                  )}
                </g>
              );
            })}

          {/* Date axis labels */}
          {labelIdx.map((i) => (
            <text
              key={i}
              x={
                i === 0
                  ? pad.left
                  : i === n - 1
                    ? width - pad.right
                    : centerX(i)
              }
              y={height - 6}
              textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}
              fill="rgba(255,255,255,0.48)"
              fontSize={10}
            >
              {series[i] ? formatDateShort(series[i].date) : ""}
            </text>
          ))}
        </svg>
      )}

      {width > 0 && !hasData && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <p className="text-sm text-muted-foreground">
            Belum ada aktivitas dalam 14 hari terakhir.
          </p>
        </div>
      )}

      {active && (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-2xl border border-white/15 bg-[#121512]/95 px-3 py-2 text-xs shadow-xl backdrop-blur-xl"
          style={{
            left: Math.min(Math.max(centerX(hover!), 74), width - 74),
          }}
        >
          <p className="mb-1 font-semibold text-white/70">
            {formatDateShort(active.date)}
          </p>
          <p className="flex items-center gap-1.5 font-semibold text-primary tabular-nums">
            <span className="inline-block h-2 w-2 rounded-full bg-primary" />
            <AnimatedCurrency value={active.income} />
          </p>
          <p className="flex items-center gap-1.5 font-semibold text-rose-400 tabular-nums">
            <span className="inline-block h-2 w-2 rounded-full bg-rose-400" />
            <AnimatedCurrency value={active.expense} />
          </p>
        </div>
      )}

      <div className="mt-2 flex items-center gap-4 px-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full bg-primary" />
          Pemasukan
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full bg-rose-400" />
          Pengeluaran
        </span>
        <span className="ml-auto text-white/45 tabular-nums">
          Maks {formatCompactIDR(max)}
        </span>
      </div>
    </div>
  );
}
