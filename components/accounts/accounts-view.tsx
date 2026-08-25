"use client";

import * as React from "react";
import { Plus, ChevronRight } from "lucide-react";
import type { Account } from "@/types/database";
import { ACCOUNT_TYPE_META } from "@/lib/constants";
import { formatIDR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { AccountForm } from "./account-form";

/**
 * "Sumber dana" — the wallet list (GoPay reference #4). Tapping a card opens
 * the edit sheet; the header button opens an empty add sheet.
 */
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
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dompet</h1>
          <p className="text-sm text-muted-foreground">
            {accounts.length} sumber dana
          </p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-1.5 rounded-full border border-white/30 bg-primary px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 shadow-[0_4px_16px_rgba(194,241,60,0.35),inset_0_1px_1px_rgba(255,255,255,0.4)] transition-all hover:scale-105 active:scale-95"
        >
          <Plus className="h-4 w-4" strokeWidth={2.8} />
          Tambah
        </button>
      </div>

      {/* Total Saldo 3D Liquid Glass Hero Card */}
      <div className="relative overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-primary/20 via-emerald-950/40 to-[#0c140d] p-6 shadow-[0_16px_40px_-6px_rgba(0,0,0,0.6)] backdrop-blur-xl text-white">
        <div className="absolute -left-10 -top-10 h-36 w-36 rounded-full bg-primary/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -right-10 h-36 w-36 rounded-full bg-primary/15 blur-3xl pointer-events-none" />

        {/* Geometric Translucent Facet Overlays */}
        <svg
          className="absolute inset-0 h-full w-full pointer-events-none opacity-25"
          viewBox="0 0 400 220"
          preserveAspectRatio="none"
        >
          <polygon points="0,0 220,0 150,220 0,220" fill="rgba(194, 241, 60, 0.18)" />
          <polygon points="180,0 400,0 400,140 260,220" fill="rgba(255, 255, 255, 0.08)" />
        </svg>

        <p className="relative z-10 text-xs font-bold uppercase tracking-wider text-white/60">Total Saldo</p>
        <p className="relative z-10 mt-1.5 text-3xl font-extrabold tracking-tight text-white tabular-nums sm:text-4xl">
          {formatIDR(totalBalance)}
        </p>
      </div>

      {/* Wallet list with 3D Liquid Glass Cards */}
      <div className="space-y-3.5">
        <h2 className="px-1 text-sm font-semibold text-muted-foreground">
          Sumber dana
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((acc) => {
            const meta = ACCOUNT_TYPE_META[acc.type];
            const color = acc.color ?? meta.color;
            const count = txCounts[acc.id] ?? 0;
            return (
              <button
                key={acc.id}
                onClick={() => openEdit(acc)}
                className="group relative overflow-hidden flex w-full items-center gap-3 rounded-3xl border border-white/15 bg-gradient-to-br from-white/10 via-white/5 to-white/[0.02] px-4 py-3.5 sm:px-4.5 sm:py-4 backdrop-blur-xl shadow-[0_8px_24px_-4px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(255,255,255,0.2)] text-left transition-all duration-200 hover:border-primary/50 hover:from-white/15 active:scale-[0.98]"
              >
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 shadow-sm transition-transform group-hover:scale-110"
                  style={{ backgroundColor: `${color}22`, color }}
                >
                  <Icon name={acc.icon_name ?? meta.icon} className="h-5.5 w-5.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-white text-sm sm:text-base group-hover:text-primary transition-colors">{acc.name}</p>
                  <p className="text-[11px] text-white/60 truncate mt-0.5">
                    {meta.label}
                    {acc.account_number ? ` · ${acc.account_number}` : ""}
                    {count > 0 ? ` · ${count} tx` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={cn(
                      "font-bold tabular-nums text-sm sm:text-base text-white",
                      acc.balance < 0 && "text-rose-400",
                    )}
                  >
                    {formatIDR(acc.balance)}
                  </span>
                  <ChevronRight className="h-4 w-4 text-white/40 group-hover:text-primary transition-colors" />
                </div>
              </button>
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
          initial={editing}
          txCount={editing ? (txCounts[editing.id] ?? 0) : 0}
          onSuccess={() => setOpen(false)}
        />
      </ResponsiveModal>
    </div>
  );
}
