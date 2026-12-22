import * as React from "react";
import { Link } from "react-router-dom";
import { ChevronRight, History, Plus } from "lucide-react";
import type { Account } from "@/types/database";
import { ACCOUNT_TYPE_META } from "@/lib/constants";
import { AnimatedCurrency } from "@/components/ui/animated-currency";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/icon";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { AccountForm } from "./account-form";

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
          onClick={openAdd}
          className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/30 bg-primary px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 shadow-[0_4px_16px_rgba(194,241,60,0.35),inset_0_1px_1px_rgba(255,255,255,0.4)] transition-all hover:scale-105 active:scale-95"
        >
          <Plus className="h-4 w-4" strokeWidth={2.8} />
          Tambah
        </button>
      </div>

      <div className="relative overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-primary/20 via-emerald-950/40 to-[#0c140d] p-5 sm:p-6 shadow-[0_16px_40px_-6px_rgba(0,0,0,0.6)] backdrop-blur-xl text-white">
        <div className="absolute -left-10 -top-10 h-36 w-36 rounded-full bg-primary/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -right-10 h-36 w-36 rounded-full bg-primary/15 blur-3xl pointer-events-none" />

        <svg
          className="absolute inset-0 h-full w-full pointer-events-none opacity-25"
          viewBox="0 0 400 220"
          preserveAspectRatio="none"
        >
          <polygon
            points="0,0 220,0 150,220 0,220"
            fill="rgba(194, 241, 60, 0.18)"
          />
          <polygon
            points="180,0 400,0 400,140 260,220"
            fill="rgba(255, 255, 255, 0.08)"
          />
        </svg>

        <p className="relative z-10 text-xs font-bold uppercase tracking-wider text-white/60">
          Total Saldo
        </p>
        <p className="relative z-10 mt-1.5 text-3xl font-extrabold tracking-tight text-white tabular-nums sm:text-4xl">
          <AnimatedCurrency value={totalBalance} />
        </p>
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
            return (
              <div
                key={acc.id}
                className="group relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-white/10 via-white/5 to-white/[0.02] p-3.5 sm:p-4 backdrop-blur-xl shadow-[0_8px_24px_-4px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(255,255,255,0.2)] transition-all duration-200 hover:border-primary/50 hover:from-white/15"
              >
                <button
                  type="button"
                  onClick={() => openEdit(acc)}
                  className="flex w-full items-center gap-3 text-left focus:outline-none"
                >
                  <span
                    className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 shadow-sm transition-transform group-hover:scale-105"
                    style={{ backgroundColor: `${color}22`, color }}
                  >
                    <Icon
                      name={acc.icon_name ?? meta.icon}
                      className="h-5 w-5"
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-white text-sm sm:text-[15px] group-hover:text-primary transition-colors">
                      {acc.name}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-white/60">
                      {meta.label}
                      {acc.account_number ? ` · ${acc.account_number}` : ""}
                      {count > 0 ? ` · ${count} tx` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={cn(
                        "font-bold tabular-nums text-[13px] sm:text-[15px] text-white",
                        acc.balance < 0 && "text-rose-400",
                      )}
                    >
                      <AnimatedCurrency value={acc.balance} />
                    </span>
                    <ChevronRight className="h-4 w-4 text-white/40 group-hover:text-primary transition-colors" />
                  </div>
                </button>

                <div className="mt-2.5 flex items-center justify-between border-t border-white/[0.08] pt-2">
                  <span className="text-[11px] text-white/45">
                    Ketuk kartu untuk ubah
                  </span>
                  <Link
                    to={`/transactions?account=${acc.id}`}
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-semibold text-white/75 transition-colors hover:border-primary/40 hover:bg-primary/15 hover:text-primary"
                  >
                    <History className="h-3 w-3 shrink-0" />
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
