"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { formatCompactIDR, formatDateShort, formatIDR } from "@/lib/format";

type Point = { date: string; income: number; expense: number; net: number };

/**
 * Animated cash-flow chart. Renders income (lime) and expense (red) as smooth
 * SVG lines with gradient area fills over a 14-day window. The paths draw
 * themselves in with Framer Motion; hovering reveals a per-day tooltip.
 *
 * Coordinates are computed in real pixels (via a ResizeObserver) so strokes
 * stay crisp instead of stretching with `preserveAspectRatio`.
 */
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

  const height = 180;
  const pad = { top: 16, right: 10, bottom: 26, left: 10 };
  const innerW = Math.max(0, width - pad.left - pad.right);
  const innerH = height - pad.top - pad.bottom;

  const max = Math.max(
    1,
    ...series.map((d) => Math.max(d.income, d.expense)),
  );

  const n = series.length;
  const x = (i: number) => pad.left + (n <= 1 ? 0 : (i / (n - 1)) * innerW);
  const y = (v: number) => pad.top + (1 - v / max) * innerH;

  const incomePts = series.map((d, i) => [x(i), y(d.income)] as const);
  const expensePts = series.map((d, i) => [x(i), y(d.expense)] as const);

  const incomeLine = smoothPath(incomePts);
  const expenseLine = smoothPath(expensePts);
  const incomeArea = areaPath(incomePts, height - pad.bottom);
  const expenseArea = areaPath(expensePts, height - pad.bottom);

  const hasData = series.some((d) => d.income > 0 || d.expense > 0);

  // X labels: first, middle, last.
  const labelIdx = n > 1 ? [0, Math.floor((n - 1) / 2), n - 1] : [0];

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    if (n === 0 || innerW === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const ratio = Math.min(1, Math.max(0, (px - pad.left) / innerW));
    setHover(Math.round(ratio * (n - 1)));
  }

  const active = hover != null ? series[hover] : null;

  return (
    <div ref={wrapRef} className="relative w-full">
      {width > 0 && (
        <svg
          width={width}
          height={height}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
          className="touch-none"
        >
          <defs>
            <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.35" />
              <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--destructive))" stopOpacity="0.28" />
              <stop offset="100%" stopColor="hsl(var(--destructive))" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Baseline */}
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={height - pad.bottom}
            y2={height - pad.bottom}
            stroke="hsl(var(--border))"
            strokeWidth={1}
          />

          {hasData && (
            <>
              {/* Areas */}
              <motion.path
                d={expenseArea}
                fill="url(#expenseFill)"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.4 }}
              />
              <motion.path
                d={incomeArea}
                fill="url(#incomeFill)"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.4 }}
              />

              {/* Lines (draw-in) */}
              <motion.path
                d={expenseLine}
                fill="none"
                stroke="hsl(var(--destructive))"
                strokeWidth={2.5}
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1, ease: "easeInOut" }}
              />
              <motion.path
                d={incomeLine}
                fill="none"
                stroke="hsl(var(--primary))"
                strokeWidth={2.5}
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1, ease: "easeInOut", delay: 0.15 }}
              />
            </>
          )}

          {/* Hover guide + markers */}
          {active && (
            <g>
              <line
                x1={x(hover!)}
                x2={x(hover!)}
                y1={pad.top}
                y2={height - pad.bottom}
                stroke="hsl(var(--muted-foreground))"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              <circle cx={x(hover!)} cy={y(active.income)} r={4} fill="hsl(var(--primary))" />
              <circle cx={x(hover!)} cy={y(active.expense)} r={4} fill="hsl(var(--destructive))" />
            </g>
          )}

          {/* X labels */}
          {labelIdx.map((i) => (
            <text
              key={i}
              x={x(i)}
              y={height - 8}
              textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}
              fill="hsl(var(--muted-foreground))"
              fontSize={10}
            >
              {formatDateShort(series[i].date)}
            </text>
          ))}
        </svg>
      )}

      {/* Empty state overlay */}
      {width > 0 && !hasData && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <p className="text-sm text-muted-foreground">
            Belum ada aktivitas dalam 14 hari terakhir.
          </p>
        </div>
      )}

      {/* Tooltip */}
      {active && (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl border border-border bg-popover px-3 py-2 text-xs shadow-lg"
          style={{
            left: Math.min(Math.max(x(hover!), 70), width - 70),
          }}
        >
          <p className="mb-1 font-medium text-muted-foreground">
            {formatDateShort(active.date)}
          </p>
          <p className="flex items-center gap-1.5 text-primary">
            <span className="inline-block h-2 w-2 rounded-full bg-primary" />
            {formatIDR(active.income)}
          </p>
          <p className="flex items-center gap-1.5 text-destructive">
            <span className="inline-block h-2 w-2 rounded-full bg-destructive" />
            {formatIDR(active.expense)}
          </p>
        </div>
      )}

      {/* Legend */}
      <div className="mt-2 flex items-center gap-4 px-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-primary" />
          Pemasukan
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-destructive" />
          Pengeluaran
        </span>
        <span className="ml-auto text-muted-foreground/70">
          Maks {formatCompactIDR(max)}
        </span>
      </div>
    </div>
  );
}

// --- path helpers ----------------------------------------------------------

/** Build a smooth (Catmull-Rom → cubic Bézier) line through the points. */
function smoothPath(pts: readonly (readonly [number, number])[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0][0]} ${pts[0][1]}`;

  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2[0]} ${p2[1]}`;
  }
  return d;
}

/** Close a smooth line down to a baseline to make a fillable area. */
function areaPath(
  pts: readonly (readonly [number, number])[],
  baseline: number,
): string {
  if (pts.length === 0) return "";
  const line = smoothPath(pts);
  const last = pts[pts.length - 1];
  const first = pts[0];
  return `${line} L ${last[0]} ${baseline} L ${first[0]} ${baseline} Z`;
}
