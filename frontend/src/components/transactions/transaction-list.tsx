import { ArrowLeftRight, Copy } from "lucide-react";
import type { TransactionWithRelations } from "@/types/database";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";
import { formatDayLabel } from "@/lib/format";
import { AnimatedCurrency } from "@/components/ui/animated-currency";
import { useTransactionModal } from "@/components/transactions/transaction-modal-context";

const STYLES = {
  income: {
    bubble: "bg-primary/15",
    icon: "text-primary",
    amount: "text-primary",
  },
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
    <div className="group flex w-full items-center gap-1.5 sm:gap-2 rounded-2xl px-2 py-2 transition-colors hover:bg-secondary/60">
      <button
        type="button"
        onClick={() => open({ transaction: tx })}
        className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3 py-0.5 text-left focus:outline-none"
      >
        <div
          className={cn(
            "flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full",
            style.bubble,
          )}
        >
          {tx.type === "transfer" ? (
            <ArrowLeftRight className={cn("h-5 w-5", style.icon)} />
          ) : (
            <Icon
              name={tx.category?.icon_name?.trim() || "circle-dollar-sign"}
              className={cn("h-5 w-5", style.icon)}
            />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm sm:text-[15px] font-semibold">
            {title}
          </p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {subtitle}
          </p>
        </div>

        <div className="text-right shrink-0">
          <p
            className={cn(
              "font-bold tabular-nums text-[13px] sm:text-sm whitespace-nowrap",
              style.amount,
            )}
          >
            <AnimatedCurrency value={tx.amount} prefix={sign} />
          </p>
        </div>
      </button>

      <button
        type="button"
        onClick={() => open({ duplicateFrom: tx })}
        aria-label={`Catat ulang ${title}`}
        title="Catat Ulang"
        className="inline-flex h-8 w-8 sm:w-auto shrink-0 items-center justify-center gap-1 rounded-full border border-white/10 bg-white/[0.04] sm:px-2.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/15 hover:text-primary active:scale-95"
      >
        <Copy className="h-3.5 w-3.5 shrink-0" />
        <span className="sr-only sm:not-sr-only">Catat Ulang</span>
      </button>
    </div>
  );
}

function groupByDate(txs: TransactionWithRelations[]) {
  const groups: {
    date: string;
    items: TransactionWithRelations[];
    net: number;
  }[] = [];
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
  grouped?: boolean;
}) {
  if (transactions.length === 0) {
    return (
      <div className="rounded-3xl border border-white/10 bg-white/[0.03] px-5 py-10 text-center text-sm text-muted-foreground">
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
          <div className="mb-1.5 flex items-center justify-between px-2">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {formatDayLabel(group.date)}
            </span>
            <span
              className={cn(
                "text-xs font-semibold tabular-nums",
                group.net > 0
                  ? "text-primary"
                  : group.net < 0
                    ? "text-destructive"
                    : "text-muted-foreground",
              )}
            >
              <AnimatedCurrency
                value={Math.abs(group.net)}
                prefix={group.net > 0 ? "+" : group.net < 0 ? "-" : ""}
              />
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
