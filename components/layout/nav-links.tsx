"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { NAV_ITEMS } from "@/lib/constants";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/** Vertical nav used inside the desktop sidebar. */
export function SidebarNav() {
  const pathname = usePathname();
  return (
    <nav className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition-colors",
              active
                ? "bg-primary/15 text-primary font-bold"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground font-medium",
            )}
          >
            <Icon name={item.icon} className="h-5 w-5" strokeWidth={active ? 2.8 : 1.8} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Fixed bottom bar for mobile, with a raised center "add" button. */
export function BottomNav({ onAdd }: { onAdd: () => void }) {
  const pathname = usePathname();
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
        href={nav.href}
        className={cn(
          "flex flex-col items-center gap-1 py-2 text-[11px] transition-all duration-200 whitespace-nowrap",
          isOuter ? "-translate-y-3.5" : "translate-y-0.5",
          isFirst && "-translate-x-2.5",
          isLast && "translate-x-2.5",
          active ? "text-primary font-bold" : "text-muted-foreground font-medium hover:text-foreground",
        )}
      >
        <Icon
          name={nav.icon}
          className={cn("h-5 w-5 transition-transform duration-200", active && "scale-110")}
          strokeWidth={active ? 2.8 : 1.8}
        />
        <span className={cn(active ? "font-bold" : "font-medium")}>{nav.label}</span>
      </Link>
    );
  };

  // SVG curve: Soft rounded outer shoulders sloping smoothly down into a center circular crater.
  // Exactly matching the reference image layout.
  const curvePath =
    "M 0 32 C 10 18, 25 12, 50 14 C 105 20, 142 40, 160 42 A 35 35 0 0 0 230 42 C 248 40, 285 20, 340 14 C 365 12, 380 18, 390 32 L 390 110 L 0 110 Z";

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 h-[110px] md:hidden pointer-events-none">
      {/* Solid Curved Background */}
      <div className="absolute inset-x-0 bottom-0 h-full w-full pointer-events-auto">
        <svg
          viewBox="0 0 390 110"
          preserveAspectRatio="none"
          className="h-full w-full drop-shadow-[0_-10px_28px_rgba(0,0,0,0.35)]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="navGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.15" />
              <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Solid dark base */}
          <path d={curvePath} fill="#121212" />
          {/* Subtle gradient overlay */}
          <path d={curvePath} fill="url(#navGradient)" />

          {/* Top green glowing border line */}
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

      {/* Nav icons — positioned nicely across the liquid glass bar */}
      <div className="absolute inset-0 mx-auto flex max-w-lg items-end justify-between px-4 pb-4 pointer-events-auto">
        <div className="flex flex-1 justify-center gap-4 sm:gap-8 pr-2">
          {left.map(item)}
        </div>

        {/* Wider spacer so icons stay away from center button */}
        <div className="w-[92px] shrink-0" />

        <div className="flex flex-1 justify-center gap-4 sm:gap-8 pl-2">
          {right.map(item)}
        </div>
      </div>

      {/* Subtle Liquid Glass Floating Center Action Button */}
      <div className="absolute bottom-[50px] left-1/2 -translate-x-1/2 pointer-events-auto z-50">
        {/* Subtle glass border ring */}
        <div className="absolute inset-[-3px] rounded-full border border-white/15 pointer-events-none" />

        <button
          onClick={onAdd}
          aria-label="Tambah transaksi"
          className="relative flex h-[56px] w-[56px] items-center justify-center rounded-full bg-gradient-to-br from-primary/95 to-primary/80 text-white shadow-[0_8px_20px_-4px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(255,255,255,0.2)] transition-all duration-200 hover:scale-105 active:scale-95"
        >
          {/* Subtle inner glass specular highlight */}
          <div className="absolute inset-0 rounded-full bg-gradient-to-b from-white/15 via-transparent to-transparent pointer-events-none" />
          <Plus className="relative z-10 h-7 w-7 text-white" strokeWidth={2.8} />
        </button>
      </div>
    </nav>
  );
}
