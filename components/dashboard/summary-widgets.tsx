import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Account } from "@/types/database";
import type { BudgetWithSpend } from "@/lib/data";
import { Icon } from "@/components/icon";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import { formatIDR } from "@/lib/format";
import { ACCOUNT_TYPE_META } from "@/lib/constants";
import { cn } from "@/lib/utils";

/**
 * Right-hand analytics column shown on desktop: a wallets breakdown and a
 * compact month-to-date budget overview. On mobile these are hidden (the
 * dedicated Dompet / Anggaran pages cover them).
 */
export function SummaryWidgets({
  accounts,
  budgets,
}: {
  accounts: Account[];
  budgets: BudgetWithSpend[];
}) {
  return (
    <div className="space-y-5">
      <AccountsWidget accounts={accounts} />
      <BudgetsWidget budgets={budgets} />
    </div>
  );
}

function WidgetHeader({ title, href }: { title: string; href: string }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h3 className="font-bold">{title}</h3>
      <Link
        href={href}
        className="flex items-center gap-0.5 text-sm font-medium text-primary transition-opacity hover:opacity-80"
      >
        Kelola
        <ChevronRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

function AccountsWidget({ accounts }: { accounts: Account[] }) {
  return (
    <Card className="p-5">
      <WidgetHeader title="Dompet" href="/accounts" />
      {accounts.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada dompet.</p>
      ) : (
        <div className="space-y-1">
          {accounts.slice(0, 6).map((acc) => {
            const meta = ACCOUNT_TYPE_META[acc.type];
            const color = acc.color ?? meta.color;
            return (
              <div key={acc.id} className="flex items-center gap-3 py-1.5">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                  style={{ backgroundColor: `${color}22`, color }}
                >
                  <Icon name={acc.icon_name ?? meta.icon} className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{acc.name}</p>
                  <p className="text-xs text-muted-foreground">{meta.label}</p>
                </div>
                <p className="text-sm font-semibold tabular-nums">
                  {formatIDR(acc.balance)}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

function BudgetsWidget({ budgets }: { budgets: BudgetWithSpend[] }) {
  return (
    <Card className="p-5">
      <WidgetHeader title="Anggaran bulan ini" href="/budgets" />
      {budgets.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Belum ada anggaran. Atur batas pengeluaran per kategori.
        </p>
      ) : (
        <div className="space-y-4">
          {budgets.slice(0, 4).map((b) => {
            const pct = b.limit_amount > 0 ? b.spent / b.limit_amount : 0;
            const over = pct >= 0.9;
            return (
              <div key={b.id}>
                <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <Icon
                      name={b.category?.icon_name ?? "circle-dollar-sign"}
                      className="h-4 w-4 shrink-0 text-muted-foreground"
                    />
                    <span className="truncate font-medium">
                      {b.category?.name ?? "Kategori"}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "shrink-0 tabular-nums",
                      over ? "text-destructive" : "text-muted-foreground",
                    )}
                  >
                    {formatIDR(b.spent)} / {formatIDR(b.limit_amount)}
                  </span>
                </div>
                <Progress
                  value={Math.min(100, pct * 100)}
                  indicatorClassName={over ? "bg-destructive" : undefined}
                />
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
