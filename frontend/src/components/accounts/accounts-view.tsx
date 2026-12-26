import * as React from "react";
import { Link } from "react-router-dom";
import { History, Plus, Wifi } from "lucide-react";
import type { Account } from "@/types/database";
import { ACCOUNT_TYPE_META } from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import { AnimatedCurrency } from "@/components/ui/animated-currency";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/icon";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { AccountForm } from "./account-form";

function formatCardNumber(raw?: string | null): string | null {
  const clean = raw?.trim();
  if (!clean) return null;
  if (/^\d{6,}$/.test(clean)) {
    return clean.replace(/(\d{4})(?=\d)/g, "$1 ");
  }
  return clean;
}

export function AccountsView({
  accounts,
  totalBalance,
  txCounts,
}: {
  accounts: Account[];
  totalBalance: number;
  txCounts: Record<string, number>;
}) {
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Account | null>(null);

  function openAdd() {
    setEditing(null);
    setOpen(true);
  }
  function openEdit(acc: Account) {
    setEditing(acc);
    setOpen(true);
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 sm:space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">Dompet</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
            {accounts.length} sumber dana
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-white/30 bg-primary px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 shadow-[0_4px_16px_rgba(209,254,23,0.35),inset_0_1px_1px_rgba(255,255,255,0.4)] transition-all hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Plus className="h-4 w-4" strokeWidth={2.8} aria-hidden="true" />
          Tambah
        </button>
      </div>

      {/* Organic Liquid Cutout Hero Card */}
      <div className="relative">
        {/* Top organic metaball-style cutout silhouette (transparent backdrop blends with page) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 66"
          preserveAspectRatio="none"
          className="block h-[54px] sm:h-[64px] w-full"
        >
          {/* Floating pill at top-right */}
          <rect x="304" y="6" width="84" height="24" rx="12" fill="#D1FE17" />

          {/* Main organic stepped top edge merging seamlessly into card body */}
          <path
            d="M 0 66 L 0 50 Q 0 38 14 38 L 44 38 Q 58 38 58 29 Q 58 20 44 20 L 22 20 Q 10 20 10 11 Q 10 2 24 2 L 66 2 Q 80 2 80 14 Q 80 26 94 26 L 116 26 Q 130 26 130 37 Q 130 48 144 48 L 166 48 Q 180 48 180 34 L 180 18 Q 180 4 196 4 L 222 4 Q 238 4 238 18 Q 238 28 252 28 L 288 28 Q 302 28 302 38 Q 302 44 316 44 L 380 44 Q 400 44 400 60 L 400 66 Z"
            fill="#D1FE17"
          />
        </svg>

        {/* Solid lime card body with crisp dark typography */}
        <div className="-mt-px rounded-b-[26px] bg-[#D1FE17] px-5 pb-5 pt-0 sm:px-6 sm:pb-6 sm:pt-0 text-[#090909]">
          <p className="-mt-2 text-xs font-semibold text-black/60">
            Total Saldo
          </p>
          <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-2xl sm:text-3xl font-semibold text-black/45 leading-none">
              {totalBalance < 0 ? "-Rp" : "Rp"}
            </span>
            <span className="truncate text-4xl sm:text-[44px] font-extrabold leading-none tracking-tight text-[#090909]">
              {formatNumber(Math.abs(totalBalance))}
            </span>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-black/10 pt-3">
            <p className="text-xs font-medium text-black/65 tabular-nums">
              {accounts.length} sumber dana aktif
            </p>
            <span className="font-brand text-sm sm:text-base tracking-wide text-[#090909]">
              RA Finance
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Sumber dana ({accounts.length})
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((acc) => {
            const meta = ACCOUNT_TYPE_META[acc.type];
            const color = acc.color ?? meta.color;
            const count = txCounts[acc.id] ?? 0;
            const formattedNumber = formatCardNumber(acc.account_number);
            const sharePct =
              totalBalance > 0 && acc.balance > 0
                ? Math.round((acc.balance / totalBalance) * 100)
                : 0;

            return (
              <div
                key={acc.id}
                className="group relative overflow-hidden rounded-[22px] border border-white/[0.16] bg-[#0a0c0a] p-4 shadow-[0_14px_32px_-12px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.2)] transition-all duration-200 hover:border-primary/50"
              >
                {/* Crisp dark-glass card lighting over lime orb */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-primary/[0.22] blur-2xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.07] via-transparent to-black/40"
                />

                {/* Main clickable card surface (opens edit modal) */}
                <button
                  type="button"
                  onClick={() => openEdit(acc)}
                  aria-label={`Ubah dompet ${acc.name}`}
                  className="relative z-10 block w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 rounded-xl"
                >
                  {/* Top row: Logo + Name/Type on left, Contactless + Share% on right */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="flex shrink-0 items-center justify-center"
                        style={{ color }}
                      >
                        <Icon
                          name={acc.icon_name ?? meta.icon}
                          className="h-6 w-6"
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-bold leading-tight tracking-tight text-white transition-colors group-hover:text-primary">
                          {acc.name}
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium leading-none text-white/60">
                          {meta.label}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {sharePct > 0 && (
                        <span className="rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[10.5px] font-semibold tabular-nums text-white/80">
                          {sharePct}%
                        </span>
                      )}
                      <Wifi
                        aria-hidden="true"
                        className="h-4 w-4 rotate-90 text-white/55"
                        strokeWidth={1.9}
                      />
                    </div>
                  </div>

                  {/* Middle row: Balance on left, Card-style account number on right */}
                  <div className="mt-3.5 flex items-baseline justify-between gap-3">
                    <p
                      className={cn(
                        "truncate text-xl font-extrabold leading-none tracking-tight tabular-nums text-white",
                        acc.balance < 0 && "text-rose-400",
                      )}
                    >
                      <AnimatedCurrency value={acc.balance} />
                    </p>
                    {formattedNumber && (
                      <p className="shrink-0 font-mono text-[11px] tracking-[0.1em] text-white/65">
                        {formattedNumber}
                      </p>
                    )}
                  </div>
                </button>

                {/* Bottom footer strip */}
                <div className="relative z-10 mt-3 flex items-center justify-between gap-2 border-t border-white/[0.09] pt-2.5">
                  <span className="text-[11px] font-medium text-white/60 tabular-nums">
                    {count > 0 ? `${count} transaksi` : "Belum ada transaksi"}
                  </span>

                  <Link
                    to={`/transactions?account=${acc.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-white/85 transition-colors hover:border-primary/50 hover:bg-primary/15 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <History className="h-3 w-3 shrink-0" aria-hidden="true" />
                    Riwayat
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <ResponsiveModal
        open={open}
        onOpenChange={setOpen}
        title={editing ? "Ubah dompet" : "Tambah dompet"}
        description="Kelola sumber dana seperti Cash, rekening bank, atau e-wallet."
      >
        <AccountForm
          key={editing?.id ?? "new"}
          initial={editing}
          txCount={editing ? (txCounts[editing.id] ?? 0) : 0}
          onSuccess={() => setOpen(false)}
        />
      </ResponsiveModal>
    </div>
  );
}
