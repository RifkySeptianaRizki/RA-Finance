import * as React from "react";
import {
  Plus,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { usePrefetchRoute } from "@/hooks/useFinanceQueries";
import { LogoMark } from "@/components/brand/logo";
import { BottomNav } from "./nav-links";
import { NotificationBell } from "./notification-bell";
import { PullToRefresh } from "./pull-to-refresh";
import { AccountMenuButton } from "./user-button";
import { InstallPWAButton } from "@/components/pwa/install-pwa-button";
import { useTransactionModal as useTxModal } from "@/components/transactions/transaction-modal-context";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { NAV_ITEMS } from "@/lib/constants";
import { Icon } from "@/components/icon";
import { LiquidGlassSurface } from "@/components/ui/liquid-glass-surface";
import { cn } from "@/lib/utils";

function initials(email: string, fullName?: string | null) {
  const clean = fullName?.trim();
  if (clean) {
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }
  return email.slice(0, 2).toUpperCase();
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

const BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

function useDateInfo() {
  const now = new Date();
  const hari = HARI[now.getDay()];
  const tgl = now.getDate();
  const bulan = BULAN[now.getMonth()];
  const tahun = now.getFullYear();
  return {
    monthYear: `${bulan} ${tahun}`,
    fullDate: `${hari}, ${tgl} ${bulan} ${tahun}`,
  };
}

function userName(email: string, fullName?: string | null) {
  const clean = fullName?.trim();
  if (clean) return clean;
  const name = email.split("@")[0] || "Pengguna";
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function AppShell({
  email,
  fullName,
  children,
}: {
  email: string;
  fullName?: string | null;
  children: React.ReactNode;
}) {
  const { open } = useTxModal();
  const { signOut } = useAuth();
  const prefetchRoute = usePrefetchRoute();
  const navigate = useNavigate();
  const [panelOpen, setPanelOpen] = React.useState(true);
  const { pathname } = useLocation();
  const dateInfo = useDateInfo();

  const ICON_RAIL_W = 68;
  const PANEL_W = 260;
  const sidebarWidth = panelOpen ? ICON_RAIL_W + PANEL_W : ICON_RAIL_W;

  async function handleSignOut() {
    await signOut();
    navigate("/login", { replace: true });
  }

  return (
    <div
      className="min-h-dvh w-full overflow-x-clip bg-background"
      style={{ "--sidebar-w": `${sidebarWidth}px` } as React.CSSProperties}
    >
      {/* ============ DESKTOP SIDEBAR ============ */}
      <div
        className="fixed inset-y-0 left-0 z-30 hidden md:flex"
        style={{
          width: sidebarWidth,
          transition: "width 300ms cubic-bezier(0.4,0,0.2,1)",
        }}
      >
        {/* ---- Icon Rail ---- */}
        <div className="flex h-full w-[68px] shrink-0 flex-col items-center gap-1 border-r border-border/40 bg-[#0c0c0c] pt-6 pb-4">
          <div className="mb-4">
            <LogoMark className="h-7 w-7" />
          </div>

          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                to={item.href}
                onPointerEnter={() => prefetchRoute(item.href)}
                onFocus={() => prefetchRoute(item.href)}
                className={cn(
                  "group relative mb-2 flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-200",
                  active
                    ? "bg-primary/10 text-primary shadow-[0_0_12px_-3px_hsl(var(--primary)/0.4)]"
                    : "text-muted-foreground hover:bg-white/5 hover:text-foreground",
                )}
                title={item.label}
              >
                <Icon name={item.icon} className="h-[22px] w-[22px]" />
                {active && (
                  <div className="absolute inset-0 rounded-xl border border-primary/20" />
                )}
              </Link>
            );
          })}

          <div className="flex-1" />

          <button
            type="button"
            onClick={() => void handleSignOut()}
            title="Keluar"
            aria-label="Keluar"
            className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground transition-all duration-200 hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>

        {/* ---- Expandable Text Panel ---- */}
        <div
          className="relative flex h-full flex-col overflow-hidden border-r border-border/40"
          style={{
            width: panelOpen ? PANEL_W : 0,
            opacity: panelOpen ? 1 : 0,
            transition:
              "width 300ms cubic-bezier(0.4,0,0.2,1), opacity 200ms ease",
          }}
        >
          <div className="absolute inset-0 bg-card/60 backdrop-blur-sm" />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-48"
            style={{
              background:
                "radial-gradient(circle at 50% 150%, hsl(var(--primary)/0.25) 0%, transparent 70%)",
            }}
          />

          <div className="relative z-10 flex h-full flex-col">
            <div className="flex items-center justify-between px-4 pt-6 pb-3">
              <h2 className="text-base font-extrabold tracking-tight">
                RA<span className="text-primary">·</span>Finance
              </h2>
              <button
                type="button"
                onClick={() => navigate("/transactions")}
                aria-label="Cari transaksi"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground"
              >
                <Search className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 px-3 py-2">
              {NAV_ITEMS.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    onPointerEnter={() => prefetchRoute(item.href)}
                    onFocus={() => prefetchRoute(item.href)}
                    className={cn(
                      "flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition-all duration-200 backdrop-blur-md",
                      active
                        ? "bg-primary/15 text-primary shadow-[inset_1px_1px_3px_hsl(var(--primary)/0.6),0_0_12px_-4px_hsl(var(--primary)/0.4)]"
                        : "bg-white/[0.04] text-muted-foreground shadow-[inset_1px_1px_2px_rgba(255,255,255,0.2)] hover:bg-white/[0.08] hover:text-foreground hover:shadow-[inset_1px_1px_3px_rgba(255,255,255,0.3)]",
                    )}
                  >
                    <Icon name={item.icon} className="h-5 w-5" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <button
                onClick={() => open()}
                className="mt-4 flex w-full items-center gap-3 rounded-3xl bg-white/[0.03] px-4 py-3 text-[13px] font-semibold text-muted-foreground backdrop-blur-md shadow-[inset_1px_1px_2px_rgba(255,255,255,0.2)] transition-all duration-200 hover:bg-primary/10 hover:text-primary hover:shadow-[inset_1px_1px_3px_hsl(var(--primary)/0.5),0_0_15px_-4px_hsl(var(--primary)/0.3)]"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>Tambah Transaksi</span>
              </button>
            </div>

            <div className="flex-1" />

            <div className="relative z-10 px-3 pb-4 pt-2">
              <div className="rounded-2xl border border-border/30 bg-white/[0.03] p-3 backdrop-blur-sm">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10 border border-border/40">
                    <AvatarFallback className="text-xs">
                      {initials(email, fullName)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {fullName?.trim() || email}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {fullName?.trim() ? email : "Akun gratis"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ============ MAIN COLUMN ============ */}
      <div className="min-w-0 transition-all duration-300 dynamic-sidebar-padding">
        <div className="main-column min-w-0">
          {/* Opaque web-background (#121212) status-bar backdrop so scrolled content never bleeds behind notch/battery/signal */}
          <div className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[env(safe-area-inset-top,0px)] bg-background md:hidden" />
          <div className="h-[env(safe-area-inset-top,0px)] bg-background md:hidden" />

          <div className="sticky top-[env(safe-area-inset-top,0px)] z-30 px-3.5 pt-2.5 pb-1 bg-gradient-to-b from-background/65 via-background/20 to-transparent pointer-events-none md:hidden">
            <header className="relative pointer-events-auto flex items-center justify-between gap-2.5 rounded-3xl px-3.5 py-2 shadow-[0_14px_38px_-8px_rgba(0,0,0,0.6)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl"
              >
                <LiquidGlassSurface radius={24} />
              </div>
              <Link
                to="/"
                className="relative z-10 flex min-w-0 flex-1 items-center gap-2.5"
                aria-label="Beranda RA Finance"
              >
                <LogoMark className="h-7 w-7 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold leading-tight text-white">
                    Halo, {userName(email, fullName)}
                  </p>
                  <p className="mt-0.5 truncate text-[10.5px] leading-tight text-white/55">
                    {dateInfo.fullDate}
                  </p>
                </div>
              </Link>

              <div className="relative z-10 flex shrink-0 items-center gap-2">
                <NotificationBell variant="mobile" />

                <AccountMenuButton email={email} fullName={fullName} />
              </div>
            </header>
          </div>

          <div className="hidden md:block sticky top-0 z-40 px-8 pt-3.5 pb-1 bg-gradient-to-b from-background/65 via-background/20 to-transparent pointer-events-none">
            <header className="relative pointer-events-auto flex items-center justify-between rounded-3xl px-4 py-2 shadow-[0_14px_38px_-8px_rgba(0,0,0,0.55)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl"
              >
                <LiquidGlassSurface radius={24} />
              </div>
              <div className="relative z-10 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPanelOpen(!panelOpen)}
                  title={panelOpen ? "Tutup panel" : "Buka panel"}
                  className="relative z-50 pointer-events-auto cursor-pointer flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.08] text-white backdrop-blur-md shadow-[inset_1px_1px_2px_rgba(255,255,255,0.3),0_4px_12px_rgba(0,0,0,0.15)] transition-all duration-200 hover:bg-white/[0.12] hover:shadow-[inset_1px_1px_3px_rgba(255,255,255,0.4),0_0_15px_-4px_hsl(var(--primary)/0.4)]"
                >
                  {panelOpen ? (
                    <PanelLeftClose className="h-4 w-4" />
                  ) : (
                    <PanelLeftOpen className="h-4 w-4" />
                  )}
                </button>
                <div>
                  <p className="text-sm font-semibold leading-tight">
                    Halo, {userName(email, fullName)}
                  </p>
                  <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">
                    {dateInfo.fullDate}
                  </p>
                </div>
              </div>

              <div className="relative z-10 flex items-center gap-1.5">
                <InstallPWAButton variant="pill" className="mr-0.5" />
                <NotificationBell variant="desktop" />
                <div className="ml-1 pl-2.5 border-l border-border/60">
                  <AccountMenuButton email={email} fullName={fullName} />
                </div>
              </div>
            </header>
          </div>

          <PullToRefresh>
            <main className="mx-auto w-full min-w-0 max-w-6xl px-4 pb-[calc(8rem+env(safe-area-inset-bottom,0px))] pt-6 md:px-8 md:pb-12 md:pt-7">
              {children}
            </main>
          </PullToRefresh>
        </div>
      </div>

      <BottomNav onAdd={() => open()} />
    </div>
  );
}
