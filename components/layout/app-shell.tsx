"use client";

import * as React from "react";
import { Plus, Search, Settings, PanelLeftClose, PanelLeftOpen, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/(auth)/actions";
import { LogoMark } from "@/components/brand/logo";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { BottomNav } from "./nav-links";
import { MobileAccountButton } from "./user-button";
import { useTransactionModal as useTxModal } from "@/components/transactions/transaction-modal-context";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Wallet, Moon, Info, Bell } from "lucide-react";
import { NAV_ITEMS } from "@/lib/constants";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";

function initials(email: string) {
  return email.slice(0, 2).toUpperCase();
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

const BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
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

function userName(email: string) {
  // Take the part before @ and capitalize
  const name = email.split("@")[0];
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/**
 * App chrome: two-column collapsible sidebar on desktop (icon rail + text panel),
 * sticky top bar and bottom navigation on mobile.
 */
export function AppShell({
  email,
  children,
}: {
  email: string;
  children: React.ReactNode;
}) {
  const { open } = useTxModal();
  const [panelOpen, setPanelOpen] = React.useState(true);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const pathname = usePathname();
  const dateInfo = useDateInfo();

  // Total sidebar width: icon rail (68px) + panel (260px) = 328px when open
  // Just icon rail (68px) when closed
  const ICON_RAIL_W = 68;
  const PANEL_W = 260;
  const sidebarWidth = panelOpen ? ICON_RAIL_W + PANEL_W : ICON_RAIL_W;

  return (
    <div className="min-h-dvh bg-background" style={{ "--sidebar-w": `${sidebarWidth}px` } as React.CSSProperties}>
      {/* ============ DESKTOP SIDEBAR ============ */}
      <div className="fixed inset-y-0 left-0 z-30 hidden md:flex" style={{ width: sidebarWidth, transition: "width 300ms cubic-bezier(0.4,0,0.2,1)" }}>
        
        {/* ---- Icon Rail (always visible) ---- */}
        <div className="flex h-full w-[68px] shrink-0 flex-col items-center gap-1 border-r border-border/40 bg-[#0c0c0c] pt-7 pb-4">
          {/* Logo glyph */}
          <div className="mb-4">
            <LogoMark className="h-9 w-9" />
          </div>

          {/* Nav icon buttons */}
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group relative mb-2 flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-200",
                  active
                    ? "bg-primary/10 text-primary shadow-[0_0_12px_-3px_hsl(var(--primary)/0.4)]"
                    : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                )}
                title={item.label}
              >
                <Icon name={item.icon as any} className="h-[22px] w-[22px]" />
                {active && (
                  <div className="absolute inset-0 rounded-xl border border-primary/20" />
                )}
              </Link>
            );
          })}

          {/* Spacer */}
          <div className="flex-1" />

          {/* Settings / Gear Button */}
          <div className="relative mb-2">
            <button
              onClick={() => setSettingsOpen(!settingsOpen)}
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-200",
                settingsOpen
                  ? "bg-white/[0.08] text-foreground"
                  : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
              )}
            >
              <Settings className="h-5 w-5" />
            </button>

            {/* Settings Popup Menu */}
            {settingsOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setSettingsOpen(false)}
                />
                <div className="absolute bottom-0 left-[60px] z-50 w-48 rounded-2xl border border-white/[0.08] bg-card p-2 shadow-[0_8px_32px_0_rgba(0,0,0,0.3)] backdrop-blur-xl animate-in fade-in zoom-in-95 duration-200">
                  <Link href="/settings" onClick={() => setSettingsOpen(false)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-white/[0.04] hover:text-foreground">
                    <Settings className="h-4 w-4" />
                    Pengaturan
                  </Link>
                  <div className="my-1 h-px bg-white/[0.04]" />
                  <form action={signOut}>
                    <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10">
                      <LogOut className="h-4 w-4" />
                      Keluar
                    </button>
                  </form>
                </div>
              </>
            )}
          </div>
        </div>

        {/* ---- Expandable Text Panel ---- */}
        <div
          className="relative flex h-full flex-col overflow-hidden border-r border-border/40"
          style={{
            width: panelOpen ? PANEL_W : 0,
            opacity: panelOpen ? 1 : 0,
            transition: "width 300ms cubic-bezier(0.4,0,0.2,1), opacity 200ms ease",
          }}
        >
          {/* Panel background with gradient glow at bottom */}
          <div className="absolute inset-0 bg-card/60 backdrop-blur-sm" />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-48"
            style={{
              background:
                "radial-gradient(circle at 50% 150%, hsl(var(--primary)/0.25) 0%, transparent 70%)",
            }}
          />

          {/* Panel content */}
          <div className="relative z-10 flex h-full flex-col">
            {/* Panel header: Website title */}
            <div className="flex items-center justify-between px-4 pt-7 pb-3">
              <h2 className="text-lg font-extrabold tracking-tight">
                M<span className="text-primary">·</span>Finance
              </h2>
              <button className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground">
                <Search className="h-4 w-4" />
              </button>
            </div>

            {/* Nav links */}
            <div className="flex-1 space-y-3 px-3 py-2">
              {NAV_ITEMS.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition-all duration-200 backdrop-blur-md",
                      active
                        ? "bg-primary/15 text-primary shadow-[inset_1px_1px_3px_hsl(var(--primary)/0.6),0_0_12px_-4px_hsl(var(--primary)/0.4)]"
                        : "bg-white/[0.04] text-muted-foreground shadow-[inset_1px_1px_2px_rgba(255,255,255,0.2)] hover:bg-white/[0.08] hover:text-foreground hover:shadow-[inset_1px_1px_3px_rgba(255,255,255,0.3)]"
                    )}
                  >
                    <Icon name={item.icon as any} className="h-5 w-5" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              {/* Add transaction shortcut */}
              <button
                onClick={() => open()}
                className="mt-4 flex w-full items-center gap-3 rounded-3xl bg-white/[0.03] px-4 py-3 text-[13px] font-semibold text-muted-foreground backdrop-blur-md shadow-[inset_1px_1px_2px_rgba(255,255,255,0.2)] transition-all duration-200 hover:bg-primary/10 hover:text-primary hover:shadow-[inset_1px_1px_3px_hsl(var(--primary)/0.5),0_0_15px_-4px_hsl(var(--primary)/0.3)]"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>Tambah Transaksi</span>
              </button>
            </div>

            {/* Spacer */}
            <div className="flex-1" />

            {/* User section at bottom */}
            <div className="relative z-10 px-3 pb-4 pt-2">
              <div className="rounded-2xl border border-border/30 bg-white/[0.03] p-3 backdrop-blur-sm">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10 border border-border/40">
                    <AvatarFallback className="text-xs">{initials(email)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{email}</p>
                    <p className="text-[11px] text-muted-foreground">Akun gratis</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>



      {/* ============ MAIN COLUMN ============ */}
      <div className="transition-all duration-300 dynamic-sidebar-padding">
        <div className="main-column">
          {/* Mobile top bar (Navbar Atas) */}
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#121212]/90 px-4 py-3 backdrop-blur-xl md:hidden shadow-[0_4px_20px_rgba(0,0,0,0.4)]">
            <div className="flex items-center gap-2.5">
              <Logo />
            </div>

            <div className="flex items-center gap-2.5">
              {/* Notification Bell */}
              <button
                type="button"
                className="relative flex h-8.5 w-8.5 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/80 transition-all hover:bg-white/15 active:scale-95"
                aria-label="Notifikasi"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-destructive border border-background" />
              </button>

              {/* Mobile Account Profile */}
              <MobileAccountButton email={email} />
            </div>
          </header>

          {/* Desktop top bar (Navbar) */}
          <div className="hidden md:block px-8 pt-6 relative z-40">
            <header className="flex items-center justify-between rounded-[2rem] border border-white/[0.08] bg-white/[0.02] px-4 py-3 backdrop-blur-xl shadow-[0_8px_32px_0_rgba(0,0,0,0.36)] ring-1 ring-white/5">
              <div className="flex items-center gap-4">
                {/* Sidebar toggle button */}
                <button
                  type="button"
                  onClick={() => setPanelOpen(!panelOpen)}
                  title={panelOpen ? "Tutup panel" : "Buka panel"}
                  className="relative z-50 pointer-events-auto cursor-pointer flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.08] text-white backdrop-blur-md shadow-[inset_1px_1px_2px_rgba(255,255,255,0.3),0_4px_12px_rgba(0,0,0,0.15)] transition-all duration-200 hover:bg-white/[0.12] hover:shadow-[inset_1px_1px_3px_rgba(255,255,255,0.4),0_0_15px_-4px_hsl(var(--primary)/0.4)]"
                >
                  {panelOpen ? (
                    <PanelLeftClose className="h-5 w-5" />
                  ) : (
                    <PanelLeftOpen className="h-5 w-5" />
                  )}
                </button>
                <div>
                  <p className="text-sm font-semibold">Halo, {userName(email)}</p>
                  <p suppressHydrationWarning className="text-xs text-muted-foreground">{dateInfo.fullDate}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" className="rounded-full text-muted-foreground hover:text-foreground">
                  <Moon className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon" className="rounded-full text-muted-foreground hover:text-foreground">
                  <Info className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon" className="relative rounded-full text-muted-foreground hover:text-foreground">
                  <Bell className="h-5 w-5" />
                  <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-destructive border border-background"></span>
                </Button>
                <div className="ml-3 pl-3 border-l border-border/60">
                  <Avatar className="h-9 w-9 border border-border/60">
                    <AvatarFallback>{initials(email)}</AvatarFallback>
                  </Avatar>
                </div>
              </div>
            </header>
          </div>

          <main className="mx-auto w-full max-w-6xl px-4 pb-40 pt-5 md:px-8 md:pb-12 md:pt-6">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile bottom nav */}
      <BottomNav onAdd={() => open()} />
    </div>
  );
}

