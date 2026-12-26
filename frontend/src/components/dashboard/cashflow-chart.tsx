import * as React from "react";
import { formatCompactIDR, formatDateShort, formatIDR } from "@/lib/format";
import { cn } from "@/lib/utils";

type Point = { date: string; income: number; expense: number; net: number };
type RangeKey = "3d" | "7d" | "14d";

const RANGE_TABS: { key: RangeKey; label: string; days: number }[] = [
  { key: "3d", label: "3 Hari", days: 3 },
  { key: "7d", label: "7 Hari", days: 7 },
  { key: "14d", label: "14 Hari", days: 14 },
];

function buildSmoothPath(coords: { x: number; y: number }[]): string {
  if (coords.length === 0) return "";
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
  let d = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[Math.max(0, i - 1)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(coords.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

export function CashflowChart({ series }: { series: Point[] }) {
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(0);
  const [range, setRange] = React.useState<RangeKey>("14d");
  const [hover, setHover] = React.useState<number | null>(null);
  const gradId = React.useId().replace(/:/g, "");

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

  const visibleSeries = React.useMemo(() => {
    const days = RANGE_TABS.find((t) => t.key === range)?.days ?? 14;
    return series.slice(-days);
  }, [series, range]);

  const { points, totalIncome, totalExpense, totalNet, hasData, minVal, maxVal } =
    React.useMemo(() => {
      let running = 0;
      let inc = 0;
      let exp = 0;
      const pts = visibleSeries.map((pt) => {
        inc += pt.income;
        exp += pt.expense;
        running += pt.net;
        return { ...pt, cumulative: running };
      });
      const vals = pts.map((p) => p.cumulative);
      const rawMin = vals.length > 0 ? Math.min(0, ...vals) : 0;
      const rawMax = vals.length > 0 ? Math.max(0, ...vals) : 1;
      const span = rawMax - rawMin;
      const padVal = span > 0 ? span * 0.1 : Math.max(1, Math.abs(rawMax) * 0.1 || 100_000);
      return {
        points: pts,
        totalIncome: inc,
        totalExpense: exp,
        totalNet: inc - exp,
        hasData: visibleSeries.some((d) => d.income > 0 || d.expense > 0),
        minVal: rawMin === 0 ? 0 : rawMin - padVal,
        maxVal: rawMax + padVal,
      };
    }, [visibleSeries]);

  const height = 186;
  const pad = { top: 14, right: 8, bottom: 26, left: 48 };
  const innerW = Math.max(0, width - pad.left - pad.right);
  const innerH = height - pad.top - pad.bottom;
  const baseline = height - pad.bottom;

  const n = points.length;
  const valueSpan = Math.max(1, maxVal - minVal);

  const coords = React.useMemo(() => {
    if (n === 0 || innerW <= 0) return [];
    return points.map((pt, i) => {
      const x = n === 1 ? pad.left + innerW / 2 : pad.left + (i / (n - 1)) * innerW;
      const ratio = (pt.cumulative - minVal) / valueSpan;
      const y = pad.top + innerH - Math.max(0, Math.min(1, ratio)) * innerH;
      return { x, y };
    });
  }, [points, n, innerW, pad.left, pad.top, innerH, minVal, valueSpan]);

  const linePath = React.useMemo(() => buildSmoothPath(coords), [coords]);
  const areaPath = React.useMemo(() => {
    if (coords.length === 0) return "";
    const first = coords[0];
    const last = coords[coords.length - 1];
    return `${linePath} L ${last.x.toFixed(2)} ${baseline.toFixed(2)} L ${first.x.toFixed(2)} ${baseline.toFixed(2)} Z`;
  }, [linePath, coords, baseline]);

  const yTicks = React.useMemo(() => {
    return [1, 0.66, 0.33, 0].map((t) => ({
      y: pad.top + (1 - t) * innerH,
      value: minVal + t * valueSpan,
    }));
  }, [pad.top, innerH, minVal, valueSpan]);

  const xLabelIndices = React.useMemo(() => {
    if (n <= 1) return [0];
    if (n <= 4) return points.map((_, i) => i);
    const step = (n - 1) / 3;
    return [0, Math.round(step), Math.round(step * 2), n - 1];
  }, [n, points]);

  function onPointer(e: React.PointerEvent<SVGSVGElement>) {
    if (n === 0 || innerW <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left - pad.left;
    const ratio = Math.max(0, Math.min(1, px / innerW));
    const idx = n === 1 ? 0 : Math.round(ratio * (n - 1));
    setHover(idx);
  }

  const activeIdx = hover != null && hover < n ? hover : null;
  const active = activeIdx != null ? points[activeIdx] : null;
  const activeCoord = activeIdx != null ? coords[activeIdx] : null;

  const lineGradId = `${gradId}-line`;
  const areaGradId = `${gradId}-area`;

  return (
    <div className="space-y-4">
      {/* 3 Top KPI Metrics */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="min-w-0">
          <p className="text-xs text-white/55">Arus Bersih</p>
          <p
            className={cn(
              "mt-0.5 truncate text-sm sm:text-base font-bold tabular-nums",
              totalNet >= 0 ? "text-white" : "text-rose-300",
            )}
          >
            {totalNet > 0 ? "+" : totalNet < 0 ? "-" : ""}
            {formatCompactIDR(Math.abs(totalNet))}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-xs text-white/55">Pemasukan</p>
          <p className="mt-0.5 truncate text-sm sm:text-base font-bold text-primary tabular-nums">
            {formatCompactIDR(totalIncome)}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-xs text-white/55">Pengeluaran</p>
          <p className="mt-0.5 truncate text-sm sm:text-base font-bold text-rose-400 tabular-nums">
            {formatCompactIDR(totalExpense)}
          </p>
        </div>
      </div>

      {/* Range Underline Tabs */}
      <div
        role="tablist"
        aria-label="Rentang waktu arus kas"
        className="flex items-center gap-5 border-b border-white/[0.08]"
      >
        {RANGE_TABS.map((tab) => {
          const isActive = range === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setRange(tab.key);
                setHover(null);
              }}
              className={cn(
                "relative pb-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
                isActive ? "text-white font-semibold" : "text-white/50 hover:text-white/80",
              )}
            >
              {tab.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-primary"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Area Line Chart */}
      <div ref={wrapRef} className="relative w-full min-w-0">
        {width > 0 && (
          <svg
            width={width}
            height={height}
            onPointerMove={onPointer}
            onPointerDown={onPointer}
            onPointerLeave={() => setHover(null)}
            className="block max-w-full touch-pan-y select-none"
          >
            <defs>
              <linearGradient id={lineGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#D1FE17" />
                <stop offset="55%" stopColor="#facc15" />
                <stop offset="100%" stopColor="#fb7185" />
              </linearGradient>
              <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#D1FE17" stopOpacity="0.28" />
                <stop offset="55%" stopColor="#facc15" stopOpacity="0.10" />
                <stop offset="100%" stopColor="#fb7185" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Horizontal Dashed Grid & Y-Axis Labels */}
            {yTicks.map((tick, idx) => (
              <g key={idx}>
                <line
                  x1={pad.left}
                  x2={width - pad.right}
                  y1={tick.y}
                  y2={tick.y}
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth={1}
                  strokeDasharray="3 4"
                />
                <text
                  x={pad.left - 8}
                  y={tick.y + 3.5}
                  textAnchor="end"
                  fill="rgba(255,255,255,0.45)"
                  fontSize={10}
                  className="tabular-nums"
                >
                  {formatCompactIDR(tick.value).replace("Rp", "")}
                </text>
              </g>
            ))}

            {/* Area Fill & Gradient Line */}
            {hasData && coords.length > 0 && (
              <>
                <path d={areaPath} fill={`url(#${areaGradId})`} />
                <path
                  d={linePath}
                  fill="none"
                  stroke={`url(#${lineGradId})`}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}

            {/* Hover Guide & Active Point Dot */}
            {activeCoord && (
              <g>
                <line
                  x1={activeCoord.x}
                  x2={activeCoord.x}
                  y1={pad.top}
                  y2={baseline}
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
                <circle
                  cx={activeCoord.x}
                  cy={activeCoord.y}
                  r={7}
                  fill="rgba(255,255,255,0.15)"
                />
                <circle
                  cx={activeCoord.x}
                  cy={activeCoord.y}
                  r={3.5}
                  fill="#ffffff"
                />
              </g>
            )}

            {/* X-Axis Date Labels */}
            {xLabelIndices.map((i) => {
              const c = coords[i];
              if (!c || !points[i]) return null;
              return (
                <text
                  key={i}
                  x={
                    i === 0
                      ? pad.left
                      : i === n - 1
                        ? width - pad.right
                        : c.x
                  }
                  y={height - 6}
                  textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}
                  fill="rgba(255,255,255,0.5)"
                  fontSize={10.5}
                  className="tabular-nums"
                >
                  {formatDateShort(points[i].date)}
                </text>
              );
            })}
          </svg>
        )}

        {width > 0 && !hasData && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <p className="text-xs text-white/60">
              Belum ada aktivitas pada rentang ini.
            </p>
          </div>
        )}

        {/* Floating Dark Tooltip Card */}
        {active && activeCoord && (
          <div
            className="pointer-events-none absolute top-1 z-20 w-[184px] -translate-x-1/2 rounded-2xl border border-white/15 bg-[#121412]/95 px-3 py-2.5 text-xs shadow-[0_14px_34px_rgba(0,0,0,0.75)] backdrop-blur-xl"
            style={{
              left: Math.min(Math.max(activeCoord.x, 96), Math.max(96, width - 96)),
            }}
          >
            <p className="mb-1.5 font-semibold text-white/75">
              {formatDateShort(active.date)}
            </p>
            <div className="space-y-1 tabular-nums">
              <div className="flex items-center justify-between gap-2">
                <span className="text-white/55">Masuk</span>
                <span className="font-semibold text-primary">
                  +{formatIDR(active.income)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-white/55">Keluar</span>
                <span className="font-semibold text-rose-400">
                  -{formatIDR(active.expense)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] pt-1">
                <span className="text-white/55">Kumulatif</span>
                <span className="font-semibold text-white">
                  {active.cumulative > 0 ? "+" : active.cumulative < 0 ? "-" : ""}
                  {formatIDR(Math.abs(active.cumulative))}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
