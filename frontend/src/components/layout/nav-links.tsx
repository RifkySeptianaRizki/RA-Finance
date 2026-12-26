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

  const renderNavItem = (nav: (typeof NAV_ITEMS)[number]) => {
    const active = isActive(pathname, nav.href);
    return (
      <Link
        key={nav.href}
        to={nav.href}
        title={nav.label}
        aria-label={nav.label}
        aria-current={active ? "page" : undefined}
        onPointerEnter={() => prefetchRoute(nav.href)}
        onFocus={() => prefetchRoute(nav.href)}
        className={cn(
          "relative flex h-[54px] w-[54px] items-center justify-center rounded-full transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
          active
            ? "border border-white/25 bg-white/[0.14] text-primary shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_4px_14px_rgba(0,0,0,0.35)]"
            : "text-white/70 hover:bg-white/[0.06] hover:text-white",
        )}
      >
        <Icon
          name={nav.icon}
          aria-hidden="true"
          className={cn(
            "h-[22px] w-[22px] transition-transform duration-200",
            active && "scale-105",
          )}
          strokeWidth={active ? 2.4 : 1.9}
        />
      </Link>
    );
  };

  // Smooth 5-lobe organic metaball dock silhouette (centers at x = 39, 117, 195, 273, 351; R = 32)
  const metaballDockPath = [
    "M 39 4",
    "C 56 4, 62 15, 78 15 C 94 15, 100 4, 117 4",
    "C 134 4, 140 15, 156 15 C 172 15, 178 4, 195 4",
    "C 212 4, 218 15, 234 15 C 250 15, 256 4, 273 4",
    "C 290 4, 296 15, 312 15 C 328 15, 334 4, 351 4",
    "A 32 32 0 0 1 351 68",
    "C 334 68, 328 57, 312 57 C 296 57, 290 68, 273 68",
    "C 256 68, 250 57, 234 57 C 218 57, 212 68, 195 68",
    "C 178 68, 172 57, 156 57 C 140 57, 134 68, 117 68",
    "C 100 68, 94 57, 78 57 C 62 57, 56 68, 39 68",
    "A 32 32 0 0 1 39 4 Z",
  ].join(" ");

  return (
    <>
      {/* Subtle bottom vignette fade on mobile only */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-[calc(104px+env(safe-area-inset-bottom,0px))] md:hidden bg-gradient-to-t from-[#090909]/85 via-[#090909]/35 to-transparent"
      />

      <nav
        aria-label="Navigasi utama"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(12px+env(safe-area-inset-bottom,0px))] z-40 flex justify-center px-3 md:hidden"
      >
        <div className="pointer-events-auto relative h-[72px] w-full max-w-[390px]">
          {/* Organic Metaball Frosted Glass Dock SVG */}
          <svg
            aria-hidden="true"
            viewBox="0 0 390 72"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_14px_30px_rgba(0,0,0,0.7)]"
          >
            <defs>
              <linearGradient id="metaballFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(36, 40, 36, 0.92)" />
                <stop offset="100%" stopColor="rgba(16, 19, 16, 0.96)" />
              </linearGradient>
              <linearGradient id="metaballRim" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(255, 255, 255, 0.34)" />
                <stop offset="50%" stopColor="rgba(255, 255, 255, 0.08)" />
                <stop offset="100%" stopColor="rgba(255, 255, 255, 0.22)" />
              </linearGradient>
            </defs>
            <path
              d={metaballDockPath}
              fill="url(#metaballFill)"
              stroke="url(#metaballRim)"
              strokeWidth="1.25"
            />
          </svg>

          {/* 5 Equal Lobe Columns */}
          <div className="relative z-10 grid h-full w-full grid-cols-5 items-center justify-items-center">
            {left.map(renderNavItem)}

            {/* Center Glossy 3D Lime Orb Add Button */}
            <button
              type="button"
              onClick={onAdd}
              aria-label="Tambah transaksi"
              className="group relative flex h-[56px] w-[56px] cursor-pointer items-center justify-center rounded-full border border-[#ebff7a]/80 transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#090909]"
              style={{
                background:
                  "radial-gradient(circle at 50% 24%, #e8ff6b 0%, #D1FE17 52%, #9dc706 100%)",
                boxShadow:
                  "0 10px 24px -4px rgba(209, 254, 23, 0.45), inset 0 2px 4px rgba(255, 255, 255, 0.7), inset 0 -3px 6px rgba(68, 92, 0, 0.45)",
              }}
            >
              {/* Glossy upper inner sheen */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-2 top-1 h-4 rounded-full bg-gradient-to-b from-white/55 to-transparent"
              />
              <Plus
                aria-hidden="true"
                className="relative z-10 h-6 w-6 text-[#1a2b04] transition-transform duration-150 group-hover:rotate-90"
                strokeWidth={2.9}
              />
            </button>

            {right.map(renderNavItem)}
          </div>
        </div>
      </nav>
    </>
  );
}
