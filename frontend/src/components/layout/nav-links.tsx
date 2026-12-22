import { Link, useLocation } from "react-router-dom";
import { Plus } from "lucide-react";
import { usePrefetchRoute } from "@/hooks/useFinanceQueries";
import { NAV_ITEMS } from "@/lib/constants";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function SidebarNav() {
  const { pathname } = useLocation();
  const prefetchRoute = usePrefetchRoute();
  return (
    <nav className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            to={item.href}
            onPointerEnter={() => prefetchRoute(item.href)}
            onFocus={() => prefetchRoute(item.href)}
            className={cn(
              "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition-colors",
              active
                ? "bg-primary/15 text-primary font-bold"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground font-medium",
            )}
          >
            <Icon
              name={item.icon}
              className="h-5 w-5"
              strokeWidth={active ? 2.8 : 1.8}
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav({ onAdd }: { onAdd: () => void }) {
  const { pathname } = useLocation();
  const prefetchRoute = usePrefetchRoute();
  const left = NAV_ITEMS.slice(0, 2);
  const right = NAV_ITEMS.slice(2);

  const item = (nav: (typeof NAV_ITEMS)[number]) => {
    const active = isActive(pathname, nav.href);
    const isFirst = nav.href === NAV_ITEMS[0].href;
    const isLast = nav.href === NAV_ITEMS[NAV_ITEMS.length - 1].href;
    const isOuter = isFirst || isLast;
    return (
      <Link
        key={nav.href}
        to={nav.href}
        onPointerEnter={() => prefetchRoute(nav.href)}
        onFocus={() => prefetchRoute(nav.href)}
        className={cn(
          "flex flex-col items-center gap-0.5 py-1.5 text-[11px] transition-all duration-200 whitespace-nowrap",
          isOuter ? "-translate-y-2.5" : "translate-y-0",
          isFirst && "-translate-x-1.5",
          isLast && "translate-x-1.5",
          active
            ? "text-primary font-bold"
            : "text-muted-foreground font-medium hover:text-foreground",
        )}
      >
        <Icon
          name={nav.icon}
          className={cn(
            "h-5 w-5 transition-transform duration-200",
            active && "scale-110",
          )}
          strokeWidth={active ? 2.8 : 1.8}
        />
        <span className={cn(active ? "font-bold" : "font-medium")}>
          {nav.label}
        </span>
      </Link>
    );
  };

  const curvePath =
    "M 0 32 C 10 18, 25 12, 50 14 C 105 20, 142 40, 160 42 A 35 35 0 0 0 230 42 C 248 40, 285 20, 340 14 C 365 12, 380 18, 390 32 L 390 110 L 0 110 Z";

  return (
    <>
      {/* Seamless Liquid-Glass Bottom Blur Fade (sleek, light & translucent) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-[calc(118px+env(safe-area-inset-bottom,0px))] md:hidden bg-gradient-to-t from-[#101310]/35 via-white/[0.04] to-transparent backdrop-blur-xl backdrop-saturate-200"
        style={{
          WebkitMaskImage:
            "linear-gradient(to top, rgba(0,0,0,1) 38%, rgba(0,0,0,0.6) 70%, rgba(0,0,0,0) 100%)",
          maskImage:
            "linear-gradient(to top, rgba(0,0,0,1) 38%, rgba(0,0,0,0.6) 70%, rgba(0,0,0,0) 100%)",
        }}
      />

      <nav className="fixed bottom-0 left-0 right-0 z-40 h-[calc(88px+max(0px,env(safe-area-inset-bottom,0px)-20px))] md:hidden pointer-events-none">
      <div className="relative h-full w-full">
        <div className="pointer-events-auto absolute inset-x-0 top-0 h-[88px] w-full">
          <svg
            viewBox="0 0 390 110"
            preserveAspectRatio="none"
            className="block h-full w-full drop-shadow-[0_-10px_28px_rgba(0,0,0,0.35)]"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="navGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.14" />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={curvePath} fill="#151815" />
            <path d={curvePath} fill="url(#navGradient)" />
            <path
              d="M 0 32 C 10 18, 25 12, 50 14 C 105 20, 142 40, 160 42 A 35 35 0 0 0 230 42 C 248 40, 285 20, 340 14 C 365 12, 380 18, 390 32"
              fill="none"
              stroke="hsl(var(--primary))"
              strokeWidth="1.5"
              strokeOpacity="0.65"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>

        <div className="pointer-events-auto absolute inset-x-0 bottom-0 top-[87px] bg-[#151815]" />

        <div className="pointer-events-auto absolute inset-0 mx-auto flex max-w-lg items-end justify-between px-3 pb-[calc(10px+max(0px,env(safe-area-inset-bottom,0px)-20px))]">
          <div className="flex flex-1 justify-around pr-1">
            {left.map(item)}
          </div>
          <div className="w-[80px] shrink-0" />
          <div className="flex flex-1 justify-around pl-1">
            {right.map(item)}
          </div>
        </div>

        <div className="pointer-events-auto absolute bottom-[calc(38px+max(0px,env(safe-area-inset-bottom,0px)-20px))] left-1/2 z-50 -translate-x-1/2">
          <div className="absolute inset-[-3px] rounded-full border border-white/15 pointer-events-none" />
          <button
            type="button"
            onClick={onAdd}
            aria-label="Tambah transaksi"
            className="relative flex h-[52px] w-[52px] items-center justify-center rounded-full bg-gradient-to-br from-primary/95 to-primary/80 text-white shadow-[0_8px_20px_-4px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(255,255,255,0.2)] transition-all duration-200 hover:scale-105 active:scale-95"
          >
            <div className="absolute inset-0 rounded-full bg-gradient-to-b from-white/15 via-transparent to-transparent pointer-events-none" />
            <Plus className="relative z-10 h-6 w-6 text-white" strokeWidth={2.8} />
          </button>
        </div>
      </div>
      </nav>
    </>
  );
}
