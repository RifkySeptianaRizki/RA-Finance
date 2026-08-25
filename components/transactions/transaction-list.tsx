"use client";

import { ArrowLeftRight } from "lucide-react";
import type { TransactionWithRelations } from "@/types/database";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";
import { formatIDR, formatDayLabel } from "@/lib/format";
import { useTransactionModal } from "@/components/transactions/transaction-modal-context";

const STYLES = {
  income: { bubble: "bg-primary/15", icon: "text-primary", amount: "text-primary" },
  expense: {
    bubble: "bg-rose-500/15",
    icon: "text-rose-400",
    amount: "text-rose-500",
  },
  transfer: {
    bubble: "bg-blue-500/15",
    icon: "text-blue-400",
    amount: "text-foreground",
  },
} as const;

function TransactionRow({
  tx,
  showDay = false,
}: {
  tx: TransactionWithRelations;
  /** Show the day label in the subtitle (used when rows aren't date-grouped). */
  showDay?: boolean;
}) {
  const { open } = useTransactionModal();
  const style = STYLES[tx.type];

  const title =
    tx.type === "transfer"
      ? "Transfer"
      : (tx.category?.name ?? (tx.note || "Tanpa kategori"));

  const parts: string[] = [];
  if (tx.type === "transfer") {
    parts.push(`${tx.account?.name ?? "?"} → ${tx.to_account?.name ?? "?"}`);
  } else {
    if (tx.account?.name) parts.push(tx.account.name);
    if (tx.note && tx.category) parts.push(tx.note);
  }
  if (showDay) parts.push(formatDayLabel(tx.date));
  const subtitle = parts.join(" · ");

  const sign = tx.type === "income" ? "+" : tx.type === "expense" ? "-" : "";

  return (
    <button
      onClick={() => open({ transaction: tx })}
      className="flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition-colors hover:bg-secondary/60"
    >
      <div
        className={cn(
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-full",
          style.bubble,
        )}
      >
        {tx.type === "transfer" ? (
          <ArrowLeftRight className={cn("h-5 w-5", style.icon)} />
        ) : (
          <Icon
            name={tx.category?.icon_name ?? "circle-dollar-sign"}
            className={cn("h-5 w-5", style.icon)}
          />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{title}</p>
        <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
      </div>

      <div className="text-right shrink-0">
        <p className={cn("font-bold tabular-nums text-xs sm:text-sm whitespace-nowrap", style.amount)}>
          {sign}
          {formatIDR(tx.amount)}
        </p>
      </div>
    </button>
  );
}

/** Group transactions by ISO date, preserving the incoming (desc) order. */
function groupByDate(txs: TransactionWithRelations[]) {
  const groups: { date: string; items: TransactionWithRelations[]; net: number }[] =
    [];
  const index = new Map<string, number>();

  for (const tx of txs) {
    let i = index.get(tx.date);
    if (i === undefined) {
      i = groups.length;
      index.set(tx.date, i);
      groups.push({ date: tx.date, items: [], net: 0 });
    }
    groups[i].items.push(tx);
    if (tx.type === "income") groups[i].net += tx.amount;
    else if (tx.type === "expense") groups[i].net -= tx.amount;
  }
  return groups;
}

export function TransactionList({
  transactions,
  emptyLabel = "Belum ada transaksi.",
  grouped = false,
}: {
  transactions: TransactionWithRelations[];
  emptyLabel?: string;
  /** When true, split rows under per-day headers showing the daily net. */
  grouped?: boolean;
}) {
  if (transactions.length === 0) {
    return (
      <div className="rounded-2xl bg-secondary/30 px-4 py-10 text-center text-sm text-muted-foreground">
        {emptyLabel}
      </div>
    );
  }

  if (!grouped) {
    return (
      <div className="space-y-0.5">
        {transactions.map((tx) => (
          <TransactionRow key={tx.id} tx={tx} showDay />
        ))}
      </div>
    );
  }

  const groups = groupByDate(transactions);

  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <div key={group.date}>
          <div className="mb-1 flex items-center justify-between px-2">
            <span className="text-sm font-semibold text-muted-foreground">
              {formatDayLabel(group.date)}
            </span>
            <span
              className={cn(
                "text-xs font-medium tabular-nums",
                group.net > 0
                  ? "text-primary"
                  : group.net < 0
                    ? "text-destructive"
                    : "text-muted-foreground",
              )}
            >
              {group.net > 0 ? "+" : group.net < 0 ? "-" : ""}
              {formatIDR(Math.abs(group.net))}
            </span>
          </div>
          <div className="space-y-0.5">
            {group.items.map((tx) => (
              <TransactionRow key={tx.id} tx={tx} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
