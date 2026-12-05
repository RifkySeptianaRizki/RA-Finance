import * as React from "react";
import { useAccounts } from "@/hooks/useFinanceQueries";
import { AccountsView } from "@/components/accounts/accounts-view";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function AccountsPage() {
  const { data: accounts = [], isLoading, isError, error, refetch } = useAccounts();

  const totalBalance = React.useMemo(
    () => accounts.reduce((sum, a) => sum + a.balance, 0),
    [accounts],
  );

  const txCounts = React.useMemo(() => {
    const map: Record<string, number> = {};
    for (const acc of accounts) {
      map[acc.id] = acc.tx_count ?? 0;
    }
    return map;
  }, [accounts]);

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-5 sm:space-y-6">
        <Skeleton className="h-12 w-48" />
        <Skeleton className="h-32 w-full rounded-3xl" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-20 rounded-3xl" />
          <Skeleton className="h-20 rounded-3xl" />
          <Skeleton className="h-20 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="mx-auto max-w-xl p-6 text-center space-y-3">
        <p className="font-semibold text-destructive">Gagal memuat dompet</p>
        <p className="text-sm text-muted-foreground">
          {error instanceof Error ? error.message : "Terjadi kesalahan."}
        </p>
        <Button onClick={() => void refetch()} size="sm">
          Coba lagi
        </Button>
      </Card>
    );
  }

  return (
    <AccountsView
      accounts={accounts}
      totalBalance={totalBalance}
      txCounts={txCounts}
    />
  );
}
